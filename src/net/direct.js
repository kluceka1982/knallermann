/**
 * A line between two browsers without anybody's help in finding each other.
 *
 * The host makes an invite, the guest makes an answer to it, and the players carry both
 * across themselves, for example in a chat. Each invite is good for one browser.
 * The public STUN servers only tell a browser its own address on the internet.
 */
import { VERSION } from './protocol.js';

const ICE_SERVERS = [ { urls: [ 'stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478' ] } ];
const GATHER_MS = 4000;

/** An error whose text is meant for the player. */
export class Trouble extends Error {}

const through = async (bytes, transform) => new Uint8Array(await new Response(new Blob([ bytes ]).stream().pipeThrough(transform)).arrayBuffer());

/** Squeezes a message into letters which survive links and chats. */
export async function pack (message)
{
    const bytes = await through(new TextEncoder().encode(JSON.stringify(message)), new CompressionStream('deflate-raw'));

    return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export async function unpack (text)
{
    try
    {
        const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));

        return JSON.parse(new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw'))));
    }
    catch
    {
        throw new Trouble('THIS CODE IS INCOMPLETE. COPY ALL OF IT');
    }
}

/** What somebody pasted or opened: { kind: 'invite' | 'answer' | 'room', code }, or null. */
export function readCode (text = '')
{
    const [ , kind, code ] = /\b(invite|answer|room)=([\w-]+)/.exec(text) ?? [];

    return kind ? { kind, code } : null;
}

/** Gives a data channel the same handles as a PeerJS connection. */
class Line
{
    constructor (peer, channel)
    {
        this.peer = peer;
        this.channel = channel;
        this.listeners = {};
        channel.onopen = () => this.listeners.open?.();
        channel.onclose = () => this.listeners.close?.();
        channel.onmessage = ({ data }) => this.receive(data);
    }

    receive (data)
    {
        let message = null;

        try { message = JSON.parse(data); }
        catch { return; }

        this.listeners.data?.(message);
    }

    on (type, listener) { this.listeners[type] = listener; }
    get open () { return this.channel.readyState === 'open'; }
    send (message) { this.channel.send(JSON.stringify(message)); }
    close () { this.peer.close(); }
}

/** Waits until the browser knows its addresses, because there is no way to send them later. */
function gathered (peer)
{
    return new Promise((resolve) =>
    {
        setTimeout(resolve, GATHER_MS);
        peer.onicegatheringstatechange = () => { if (peer.iceGatheringState === 'complete') { resolve(); } };
    });
}

/** The host's side. Returns { id, code, line, accept(sdp) }. */
export async function createInvite ()
{
    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const line = new Line(peer, peer.createDataChannel('knallermann', { negotiated: true, id: 0 }));
    const id = crypto.randomUUID().slice(0, 8);
    const ready = gathered(peer);

    await peer.setLocalDescription();
    await ready;

    return {
        id, line,
        code: await pack({ v: VERSION, id, sdp: peer.localDescription.sdp }),
        accept: (sdp) => peer.setRemoteDescription({ type: 'answer', sdp })
    };
}

/** The guest's side. Returns { code, line }. The line opens once the host has the answer. */
export async function answerInvite (text)
{
    const { v, id, sdp } = await unpack(text);

    if (v !== VERSION) { throw new Trouble('ONE OF YOU HAS AN OLD VERSION. RELOAD THE PAGE'); }

    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const line = new Line(peer, peer.createDataChannel('knallermann', { negotiated: true, id: 0 }));

    await peer.setRemoteDescription({ type: 'offer', sdp });

    const ready = gathered(peer);

    await peer.setLocalDescription();
    await ready;

    return { line, code: await pack({ v: VERSION, id, sdp: peer.localDescription.sdp }) };
}
