import { bell, chip, hat, howl, kick, snare, wind } from '../lib/instruments.js';
import { chordal, hits, melody, rep } from '../lib/sequencer.js';

/** Glass bells over a cold pad. The low, ticking bass keeps it uneasy. */

const LEAD = [
    'D5:6 F5:2 A5:6 E5:2',
    'F5:6 D5:2 Bb4:4 D5:4',
    'G5:6 Bb5:2 D6:4 C6:2 Bb5:2',
    'A5:8 C#5:4 E5:4',
    'D6:6 A5:2 F5:4 A5:4',
    'C6:6 A5:2 F5:4 C5:4',
    'Bb4:4 D5:4 G5:4 Bb5:4',
    'A5:4 E5:4 C#5:6 .:2',
    //  Second half
    '.:4 F5:2 Bb5:2 D6:6 C6:2',
    '.:4 E5:2 G5:2 C6:6 Bb5:2',
    'A5:3 D6:3 F6:2 E6:4 D6:4',
    'A5:12 .:4',
    '.:4 F5:2 Bb5:2 D6:6 F6:2',
    'E6:6 D6:2 C6:4 G5:4',
    'C#6:6 A5:2 E5:4 G5:4',
    'A5:8 E5:2 G5:2 C#5:2 E5:2',
    //  Break
    ...rep(null, 4)
];

const SPARKLE = '0.2.3.5.4.3.2.3.';

export default {
    bpm: 108,
    loop: true,
    chords: [ 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'F', 'Gm', 'A', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A', 'Dm', 'Bb', 'Gm', 'A' ],
    tracks: [
        { name: 'bells', play: bell, part: melody(LEAD), gain: 0.34, pan: 0.05, echo: 0.45, options: { ratio: 3.5, bite: 1.6, ring: 1.1 } },
        { name: 'lead body', play: chip, part: melody(LEAD), gain: 0.10, pan: -0.1, echo: 0.3, options: { wave: 'triangle', vibrato: 14, attack: 0.02 } },
        { name: 'sparkle', play: bell, part: chordal(72, rep(SPARKLE, 20)), gain: 0.11, pan: 0.55, echo: 0.4, options: { ratio: 5, bite: 0.8, ring: 0.35 } },
        { name: 'pad low', play: chip, part: chordal(55, rep('0---------------', 20)), gain: 0.09, pan: -0.5, gate: 1, options: { wave: 'sawtooth', spread: 9, cutoff: 1100, attack: 0.25, sustain: 1, release: 0.5 } },
        { name: 'pad middle', play: chip, part: chordal(55, rep('1---------------', 20)), gain: 0.09, pan: 0.5, gate: 1, options: { wave: 'sawtooth', spread: 9, cutoff: 1100, attack: 0.25, sustain: 1, release: 0.5 } },
        { name: 'pad high', play: chip, part: chordal(55, rep('2---------------', 20)), gain: 0.08, gate: 1, options: { wave: 'sawtooth', spread: 7, cutoff: 1300, attack: 0.3, sustain: 1, release: 0.5 } },
        { name: 'low answer', play: chip, part: melody([ ...rep(null, 16), 'D4:3 F4:3 A4:6 .:4', 'Bb3:3 D4:3 F4:6 .:4', 'G3:3 Bb3:3 D4:6 .:4', 'A3:4 C#4:4 E4:4 G4:4' ]), gain: 0.27, pan: -0.2, echo: 0.4, options: { wave: 0.125, vibrato: 12 } },
        { name: 'bass', play: chip, part: chordal(33, [ ...rep('r.r...r.r.r...f.', 16), ...rep('r-----r-----r-r-', 4) ]), gain: 0.40, gate: 0.9, options: { wave: 'triangle', sustain: 0.8, release: 0.08 } },
        { name: 'kick', play: kick, part: hits([ ...rep('X.........x.....', 16), ...rep('X...............', 4) ]), gain: 0.50 },
        { name: 'snare', play: snare, part: hits([ ...rep('........x.......', 15), '........x...x.xx', null, null, null, '............o.xX' ]), gain: 0.43 },
        { name: 'tick', play: hat, part: hits(rep('x.o.o.x.o.x.o.oo', 20)), gain: 0.20, pan: 0.35, options: { fall: 0.03 } },
        { name: 'wind', play: wind, part: melody(rep('A4:16', 20).map((bar, i) => (i % 2 ? null : bar))), gain: 0.55, pan: -0.2, gate: 3.2 },
        { name: 'far wolf', play: howl, part: melody([ ...rep(null, 11), '.:4 A4:12', ...rep(null, 7), 'E4:16' ]), gain: 0.12, pan: 0.5, echo: 0.8, gate: 1.4 }
    ]
};
