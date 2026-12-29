/** Colours shared by all drawings. A ramp runs from dark to light and shifts in hue. */
export const INK = 0x1a1630;

export const RAMP = {
    white: [ 0x7484bc, 0xaebfe8, 0xe2ebff, 0xffffff ],
    blue: [ 0x1f3a93, 0x2f5fd0, 0x4f8df5, 0x9ccdff ],
    red: [ 0x7a1c3a, 0xb82a3e, 0xea4a40, 0xff8a62 ],
    green: [ 0x1c6b4a, 0x2fa055, 0x5fd45f, 0xbcf78c ],
    yellow: [ 0xb0621a, 0xe5982a, 0xffd03a, 0xfff294 ],
    brown: [ 0x4a2820, 0x74432a, 0xa56a3a, 0xd49c5c ],
    cream: [ 0xc98a6a, 0xf0bd92, 0xffdfb8, 0xfff2dc ],
    orange: [ 0x8f2f1c, 0xd4541f, 0xff8a2a, 0xffc060 ],
    iron: [ 0x1c1a34, 0x2e2d50, 0x4c5080, 0x98a2d0 ],
    soot: [ 0x1c1826, 0x332c40, 0x4e465c, 0x7a7088 ],
    purple: [ 0x35205c, 0x5a3590, 0x8a55c8, 0xc896f0 ]
};

/** The four characters, in player order. */
export const CAST = [
    { name: 'Boing', main: RAMP.white, second: RAMP.blue, boots: RAMP.blue, ink: 0x18224e },
    { name: 'Fang', main: RAMP.red, second: RAMP.cream, boots: RAMP.soot, ink: 0x3c0e28 },
    { name: 'Gloop', main: RAMP.green, second: RAMP.green, boots: RAMP.green, ink: 0x0c3a34 },
    { name: 'Rollo', main: RAMP.yellow, second: RAMP.orange, boots: RAMP.brown, ink: 0x4a2410 }
];
