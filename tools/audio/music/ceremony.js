import { bell, chip, crackle, crash, hat, howl, kick, sleigh, snare } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** A proud little march for the award ceremony and the high score table. */

const LEAD = [
    'F5:6 C5:2 F5:4 A5:4',
    'G5:6 E5:2 C5:4 .:4',
    'A5:6 F5:2 A5:4 D6:4',
    'Bb5:10 A5:2 G5:2 F5:2',
    'C6:6 A5:2 F5:4 A5:4',
    'G5:4 C6:4 E5:4 G5:4',
    'F5:4 D5:4 E5:4 G5:4',
    'F5:12 .:4',
    //  Second half
    'D6:6 C6:2 Bb5:4 D6:4',
    'C6:6 Bb5:2 A5:4 F5:4',
    'E5:4 G5:4 C6:6 Bb5:2',
    'A5:12 .:4',
    'D6:4 D6:2 D6:2 F6:4 D6:4',
    'C6:6 A5:2 F5:4 A5:4',
    'Bb5:4 G5:4 G5:4 E5:4',
    'G5:4 .:2 C5:2 C5:4 E5:4'
];

const MARCH = 'x..xx.x.x..xx.xx';

export default {
    bpm: 116,
    loop: true,
    chords: [ 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb C', 'F', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'Gm C', 'C' ],
    tracks: [
        { name: 'trumpet', play: chip, part: melody(LEAD), gain: 0.38, echo: 0.28, options: { wave: 0.25, spread: 7, vibrato: 18, sustain: 0.75 } },
        { name: 'horns low', play: chip, part: chordal(57, rep('0--.0.0.0---0---', 16)), gain: 0.11, pan: -0.4, options: { wave: 0.5, cutoff: 2200, spread: 5 } },
        { name: 'horns high', play: chip, part: chordal(57, rep('2--.2.2.2---2---', 16)), gain: 0.11, pan: 0.35, options: { wave: 0.5, cutoff: 2200, spread: 5 } },
        { name: 'chimes', play: bell, part: chordal(72, [ ...rep(null, 8), ...rep('0.2.3.2.1.2.3.2.', 8) ]), gain: 0.12, pan: 0.5, echo: 0.3, options: { ratio: 4, bite: 1, ring: 0.5 } },
        { name: 'wolves', play: howl, part: melody([ ...rep(null, 7), 'A4:16', ...rep(null, 3), 'D5:16', ...rep(null, 4) ]), gain: 0.17, pan: -0.35, echo: 0.5, gate: 1.3 },
        { name: 'hearth', play: crackle, part: melody([ 'C4:16', 'E4:16', 'G4:16', 'B4:16' ].flatMap((bar) => rep(bar, 4))), gain: 0.84, pan: 0.4, gate: 1 },
        { name: 'sleigh bells', play: sleigh, part: hits(rep('x...x...x...x.o.', 16)), gain: 0.36, pan: -0.45 },
        { name: 'tuba', play: chip, part: chordal(36, [ ...rep('r---f---r---f---', 15), 'r---f---r-r-f-f-' ]), gain: 0.32, gate: 0.75, options: { wave: 'triangle', sustain: 0.85, release: 0.05 } },
        { name: 'bass drum', play: kick, part: hits(rep('X.......X.......', 16)), gain: 0.58 },
        { name: 'marching snare', play: snare, part: hits([ ...rep(MARCH, 7), 'x..xx.x.xoxoxxXX', ...rep(MARCH, 7), 'x.xxx.xxxxxxXXXX' ]), gain: 0.28, pan: 0.1 },
        { name: 'hat', play: hat, part: hits(rep('....x.......x...', 16)), gain: 0.28, pan: -0.25, options: { fall: 0.12 } },
        { name: 'cymbals', play: crash, part: hits([ 'X', ...rep(null, 7), 'X' ]), gain: 0.22, pan: -0.3 }
    ]
};
