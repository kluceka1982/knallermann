/** Small pictograms as text art, up to 14 x 14 pixels. Shared by menus, power-ups and awards. */
import { INK } from './palette.js';

const KEY = {
    W: 0xffffff, w: 0xc4d2f4, g: 0x7c8cc0, d: 0x3c4070, K: INK,
    R: 0xf05048, r: 0xa8243c, O: 0xff8a2a, Y: 0xffd03a, y: 0xd8861e, L: 0xfff294,
    B: 0x4f8df5, b: 0x2a52b8, C: 0x7af0ff, c: 0x35b8ff, G: 0x6cdc62, h: 0x2a9450,
    P: 0xd0a4f8, p: 0x8a55c8, N: 0xb0733e, n: 0x74432a, S: 0xe0ac6c, M: 0xff8cb4
};

export const ICONS = {
    bomb: [
        '.........YW',
        '........S.Y',
        '.......S...',
        '...dddgg...',
        '..dWWdddd..',
        '.dWWdddddK.',
        '.dWddddddK.',
        '.ddddddddK.',
        '.ddddddddK.',
        '..ddddddK..',
        '...KKKKK...'
    ],
    fire: [
        '.....R.....',
        '....RR.....',
        '....ROR..R.',
        '...ROOR.RR.',
        'R.ROOOORRR.',
        'RRROOYOOOR.',
        'ROOOYYYOOOR',
        'ROOYYWYYOOR',
        'ROOYWWWYOOR',
        '.ROYWWWYOR.',
        '..ROYYYOR..',
        '...RRRRR...'
    ],
    speed: [
        '.....RRRRR..',
        'W....RrrrR..',
        '.WW..RRRRR..',
        '.....RRRRW..',
        'WWW..RRRWRR.',
        '.....RRRRWRR',
        '.WW..RRRRRRR',
        'W....WWWWWWW',
        '.....ggggggg'
    ],
    kick: [
        '.NNNN.......',
        '.SNNN.......',
        '.SNNN...Y...',
        '.SNNN.Y.Y.Y.',
        '.SNNNn.YWY..',
        '.SNNNNnWWWYY',
        '.SNNNNNYWY..',
        '.NNNNNNY.Y.Y',
        '.KKKKKK.Y...'
    ],
    pierce: [
        '.......C.....',
        '.......CC....',
        'R.OO...CWC...',
        '.ROOYYYYWWC..',
        'ROYYWWWWWWWC.',
        '.ROOYYYYWWC..',
        'R.OO...CWC...',
        '.......CC....',
        '.......C.....'
    ],
    fullfire: [
        '.....RR.....',
        '....ROOR....',
        '....OYYO....',
        '....OYYO....',
        '.ROOYYYYOOR.',
        'ROYYYWWYYYOR',
        'ROYYYWWYYYOR',
        '.ROOYYYYOOR.',
        '....OYYO....',
        '....OYYO....',
        '....ROOR....',
        '.....RR.....'
    ],
    shield: [
        'WWWWWWWWWWW',
        'WcccccBBBBW',
        'WccWccBBBBW',
        'WcWWccBBBBW',
        'WcccccBBBBW',
        'WBBBBBbbbbW',
        'WBBBBBbbbbW',
        '.WBBBBbbbW.',
        '..WBBBbbW..',
        '...WBBbW...',
        '....WWW....'
    ],
    skull: [
        '..WWWWWWW..',
        '.WWWWWWWWw.',
        '.WWWWWWWWw.',
        '.WrRWWrRWw.',
        '.WRRWWRRWw.',
        '.WWWWKWWww.',
        '..WWWWWww..',
        '...WKWKw...',
        '...WWWww...'
    ],
    glove: [
        '....R.R.....',
        '...RRRRR.R..',
        '...RRRRRRR..',
        '.R.RMRRRRR..',
        '.RRRRRRRRR..',
        '.RRRRRRRRr..',
        '..RRRRRRr...',
        '...WWWWW....',
        '...RRRrr....'
    ],
    remote: [
        '......R....',
        '.....R.....',
        '......g....',
        '..wwwwggg..',
        '..wRRwwgg..',
        '..wRRwwgg..',
        '..wwwwwgg..',
        '..wGwYwgg..',
        '..wwwwwgg..',
        '..wBwCwgg..',
        '..wwwwwgg..'
    ],
    mine: [
        '.....RR.....',
        '....RMMR....',
        '..ggwwwwgg..',
        '.gwwwwwwwwg.',
        'gdddddddddKg',
        '.gKKKKKKKKg.',
        'g.g......g.g'
    ],
    mole: [
        '...PPPPP...',
        '..PWPPPPP..',
        '.PPPPPPPPp.',
        '.PWKPPWKPp.',
        '.PWKPPWKPp.',
        '.PPPPPPPPp.',
        '.PPPPPPPpp.',
        '.P.PP.PP.p.'
    ],
    magnet: [
        '.WWW...WWW.',
        '.WWW...WWW.',
        '.RRR...RRr.',
        '.RRR...RRr.',
        '.RRR...RRr.',
        '.RMRR.RRRr.',
        '.RRMRRRRRr.',
        '..RRRRRRr..',
        '...RRRrr...'
    ],
    star: [
        '......Y......',
        '......Y......',
        '.....YLY.....',
        '.....YLY.....',
        'YYYYYLLLYYYYY',
        '.YLLLLLLLYYy.',
        '..YLLKLKYYy..',
        '...YLKLKYy...',
        '...YLLLYYy...',
        '..YLLYyYYy...',
        '..YYy...yYy..',
        '.Yy.......yy.'
    ],
    swap: [
        '.......G....',
        '.......GG...',
        'GGGGGGGGGG..',
        'GGGGGGGGGGG.',
        '.......GG...',
        '....M..G....',
        '...MM.......',
        '.MMMMMMMMMMM',
        '..MMMMMMMMMM',
        '...MM.......',
        '....M.......'
    ],
    clock: [
        '....CCC....',
        '..CCWWWCC..',
        '.CWWWbWWWC.',
        '.CWWWbWWWC.',
        'CWWWWbWWWWC',
        'CWbWWbbbWWC',
        'CWWWWWWWWWC',
        '.CWWWWWWWC.',
        '.CWWWbWWWC.',
        '..CCWWWCC..',
        '....CCC....'
    ],
    keyboard: [
        'wwwwwwwwwwwww',
        'wKwKwKwKwKwKw',
        'wwwwwwwwwwwww',
        'wwKwKwKwKwKww',
        'wwwwwwwwwwwww',
        'wKwKKKKKKKwKw',
        'ggggggggggggg'
    ],
    gamepad: [
        '..www...www..',
        '.wwwwwwwwwww.',
        '.wwKwwwwwRww.',
        'wwKKKwwwGwBww',
        'wwwKwwwwwYwww',
        'wwwwwwwwwwwww',
        'wwwwg...gwwwg',
        '.wwg.....wwg.'
    ],
    bot: [
        '......R.....',
        '......g.....',
        '..wwwwwwwg..',
        '..wwwwwwwg..',
        'g.wCCwCCwg.g',
        'g.wCCwCCwg.g',
        '..wwwwwwwg..',
        '..wKwKwKwg..',
        '..gggggggg..'
    ],
    empty: [
        '..gg.gg.gg..',
        '.g........g.',
        '.....gg.....',
        'g....gg....g',
        'g..gggggg..g',
        '...gggggg...',
        'g....gg....g',
        'g....gg....g',
        '.g........g.',
        '..gg.gg.gg..'
    ],
    trophy: [
        '..YYYYYYYY..',
        'YYYLYYYYyYYy',
        'Y.YLYYYYy..y',
        'Y.YLYYYYy..y',
        '.YYLYYYYyyy.',
        '...YYYYy....',
        '....YYy.....',
        '.....Y......',
        '....YYy.....',
        '...nnnnn....'
    ],
    ghost: [
        '...WWWWW...',
        '..WWWWWWW..',
        '.WWWWWWWWw.',
        '.WWKKWKKWw.',
        '.WWKKWKKWw.',
        '.WWWWWWWWw.',
        '.WWWKKWWWw.',
        '.WWWWWWWww.',
        '.WWWWWWWww.',
        '.W.WW.Ww.w.'
    ],
    ice: [
        '.....C.....',
        '...C.C.C...',
        '....CCC....',
        '.C...C...C.',
        '..CC.W.CC..',
        '...CWWWC...',
        '..CC.W.CC..',
        '.C...C...C.',
        '....CCC....',
        '...C.C.C...',
        '.....C.....'
    ],
    belt: [
        '.YY..YY..YY.',
        '..YY..YY..YY',
        '...YY..YY..Y',
        '..YY..YY..YY',
        '.YY..YY..YY.',
        'wwwwwwwwwwww',
        'wKKwwKKwwKKw',
        '.ww..ww..ww.'
    ],
    blackout: [
        '....LLLL...',
        '..LLLYy....',
        '.LLLYy.....',
        '.LLYy......',
        'LLLYy......',
        'LLLYy......',
        '.LLLYy.....',
        '.LLLLYyyy..',
        '..LLLLLLYYY',
        '....LLLL...'
    ],
    gravity: [
        'P...PPP...P',
        'P...PWP...P',
        '....PWP....',
        'P...PWP...P',
        'P.PPPWPPP.P',
        '...PWWWP...',
        '....PWP....',
        '.....P.....',
        '...........',
        'ppppppppppp'
    ],
    chain: [
        '.wwww.......',
        'ww..wg......',
        'w....g......',
        'w...www.....',
        'wg.ww.wg....',
        '.ggwg..wwww.',
        '...w..ww..wg',
        '...wg.w....g',
        '....ggwg...g',
        '......wg..gg',
        '.......gggg.'
    ],
    online: [
        '...cBBBB...',
        '..GGcBGGB..',
        '.GGGGBBGGb.',
        'cGGGBBBBGBb',
        'cBGGBBBBBBb',
        'BBBGGGBBBGb',
        'BBBGGGGBGGb',
        '.BBBGGBBGb.',
        '..BBGBBbb..',
        '...Bbbbb...'
    ],
    sound: [
        '......w.....',
        '.....ww..C..',
        '....www...C.',
        'wwwwwww.C..C',
        'wwwwwww..C.C',
        'wwwwwww..C.C',
        'ggggwww.C..C',
        '....ggw...C.',
        '.....gg..C..',
        '......g.....'
    ],
    target: [
        '....RRRR....',
        '..RRWWWWRR..',
        '.RWWWWWWWWR.',
        '.RWWRRRRWWR.',
        'RWWRRWWRRWWR',
        'RWWRWRRWRWWR',
        'RWWRWRRWRWWR',
        'RWWRRWWRRWWR',
        '.RWWRRRRWWR.',
        '.RWWWWWWWWR.',
        '..RRWWWWRR..',
        '....RRRR....'
    ],
    heart: [
        '..RRR.RRR..',
        '.RMMRRRRRR.',
        'RMWMRRRRRRr',
        'RMMRRRRRRRr',
        'RRRRRRRRRRr',
        '.RRRRRRRRr.',
        '..RRRRRRr..',
        '...RRRRr...',
        '....RRr....',
        '.....r.....'
    ],
    gift: [
        '..YYY.YYY..',
        '..Y.YYY.Y..',
        'PPPPPYPPPPp',
        'PPPPPYPPPPp',
        '.pppyYyppp.',
        '.PPPPYPPPp.',
        '.PPPPYPPPp.',
        '.PPPPYPPPp.',
        '.PPPPYPPPp.',
        '.ppppypppp.'
    ]
};

/** Paints an icon around a centre point, with a dark outline. */
export function icon (p, name, cx, cy, ink = INK)
{
    const rows = ICONS[name];
    const width = Math.max(...rows.map((row) => row.length));

    return p.part(ink, (q) => q.map(Math.round(cx - width / 2), Math.round(cy - rows.length / 2), rows, KEY));
}
