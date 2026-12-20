/**
 * Pixel art, drawn by hand as text. One character is one pixel:
 *   a  main colour    l  lighter    d  darker    w  white    k  near black    t  tears    .  empty
 * The runner also uses h (hair), s (skin) and p (trousers).
 */
const art = (text: string) => text.trim().split('\n').map((line) => line.trim());

const HEAD = `
...hhhh...
..hhhhhh..
..aaaaaa..
..hssks...
...ssss...`;

export const RUN_FRAMES = [
  art(`${HEAD}
..aaaa.s..
.saaaaas..
s.aaaa....
..pppp....
.pp..pp...
pp....pp..
w......ww.`),
  art(`${HEAD}
...aaaa...
..saaaas..
..saaaa...
...ppp....
...pppp...
....ppww..
...ww.....`),
  art(`${HEAD}
...aaaa...
.ssaaaass.
...aaaa...
..pppp....
..pp.pp...
.pp...pp..
.ww...ww..`),
  art(`${HEAD}
...aaaa...
...saaas..
...aaaas..
...ppp....
..pppp....
.wwpp.....
....ww....`),
];

export const IDLE_FRAME = art(`${HEAD}
...aaaa...
..saaaas..
..saaaas..
...aaaa...
...pppp...
...p..p...
...ww.ww..`);

export const CHEER_FRAME = art(`
...hhhh...
s.hhhhhh.s
s.aaaaaa.s
.shssks.s.
.s.ssss.s.
..aaaaaa..
...aaaa...
...aaaa...
...pppp...
...p..p...
..pp..pp..
..ww..ww..`);

/** Sat down, facing you, bawling. */
export const CRY_FRAMES = [
  art(`
..........
..hhhhhh..
.hhhhhhhh.
.aaaaaaaa.
.hskssksh.
.sstsstss.
..stkkts..
..aaaaaa..
.saaaaaas.
..aaaaaa..
.ppp..ppp.
.www..www.`),
  art(`
..........
..........
..hhhhhh..
.hhhhhhhh.
.aaaaaaaa.
.hskssksh.
.ttskkstt.
..tskkst..
.saaaaaas.
.saaaaaas.
.ppp..ppp.
.www..www.`),
];

export const FLAME = art(`
.....a......
.....aa.....
.....aaa....
...a.aaaa...
..aa.aaaaa..
..aaaaaaaa..
.aaaallaaaa.
.aaallllaaa.
.aaalllllaa.
.aaalwwllaa.
..aalwwlaa..
...aallaa...`);

/** Sidebar menu. */
export const MENU_ICONS = {
  plan: art(`
...l....l...
.aalaaaalaa.
.aalaaaalaa.
.dddddddddd.
.lwwwwwwwwl.
.laawaawaal.
.laawaawaal.
.lwwwwwwwwl.
.laawkkwwwl.
.laawkkwwwl.
.llllllllll.
............`),
  review: art(`
............
...dddddddd.
...daaaaaad.
.llllllllad.
.lwwwwwwlad.
.lwaaaawlad.
.lwwwwwwlad.
.lwaaawwlad.
.lwwwwwwldd.
.llllllll...
............
............`),
  companies: art(`
....llll....
....lwwl....
.aaaaaaaaaa.
.awwawwawwa.
.aaaaaaaaaa.
.awwawwawwa.
.aaaaaaaaaa.
.awwakkawwa.
.aaaakkaaaa.
.aaaakkaaaa.
dddddddddddd
............`),
  stats: art(`
.........w..
........www.
.........w..
............
........lll.
....lll.aaa.
....aaa.aaa.
....aaa.aaa.
lll.aaa.aaa.
aaa.aaa.aaa.
aaa.aaa.aaa.
dddddddddddd`),
  admin: art(`
....llll....
.lllaaaalll.
.laaaaaaaad.
.laaaaaawad.
.laaaaawwad.
.lawaawwaad.
.lawwwwaaad.
..lawwaaad..
..laaaaaad..
...laaaad...
....dddd....
............`),
};

/** Pacer, without a face or arms: PacerBot draws those, since they move. */
export const PACER_BODY = art(`
......ll......
......dd......
.llllllllllll.
laaaaaaaaaaaal
lakkkkkkkkkkal
aakkkkkkkkkkaa
aakkkkkkkkkkaa
aakkkkkkkkkkaa
dakkkkkkkkkkad
.daaaaaaaaaad.
.....dddd.....
..laaaaaaaal..
..aaaaaaaaaa..
..aaaaaaaaaa..
..dddddddddd..
...dd....dd...
..lll....lll..`);

/** Just the head, for beside its messages. */
export const PACER_HEAD = art(`
......ll......
......dd......
.llllllllllll.
laaaaaaaaaaaal
lakkkkkkkkkkal
aakkllkkllkkaa
aakkllkkllkkaa
aakkkkkkkkkkaa
dakkkkkkkkkkad
.daaaaaaaaaad.`);

/** The sidebar's controls, drawn at two screen pixels each. A sun or a gear needs all of 12 by 12 to be readable. */
export const CONTROL_ICONS = {
  search: art(`
.llll...
l....l..
l....l..
l....l..
l....l..
.llllaa.
.....aaa
......aa`),
  sun: art(`
.....ll.....
.l...ll...l.
..l......l..
....aaaa....
...allaaa...
ll.alaaaa.ll
ll.aaaaaa.ll
...aaaaaa...
....aaaa....
..l......l..
.l...ll...l.
.....ll.....`),
  moon: art(`
....llll....
..llaa......
.laaa.......
.laa.....l..
laaa....lll.
laaa.....l..
laaa........
laaaa.....a.
.laaaa...aa.
.aaaaaaaaaa.
..aaaaaaaa..
....dddd....`),
  settings: art(`
....llll....
.ll.llll.ll.
.llllllllaa.
..laaaaaaa..
llaaa..aaaaa
llaa....aaaa
llaa....aaaa
laaaa..aaaaa
..aaaaaaaa..
.aaaaaaaadd.
.dd.dddd.dd.
....dddd....`),
  login: art(`
....aaaaaaa.
....a.....a.
..........a.
....l.....a.
....ll....a.
lllllll...a.
lllllll...a.
....ll....a.
....l.....a.
..........a.
....a.....a.
....aaaaaaa.`),
  close: art(`
aaaaaaaa
a.a....a
a.a..l.a
a.a.l..a
a.a.l..a
a.a..l.a
a.a....a
aaaaaaaa`),
  open: art(`
aaaaaaaa
a.a....a
a.a.l..a
a.a..l.a
a.a..l.a
a.a.l..a
a.a....a
aaaaaaaa`),
};

export const FLAG = art(`
dll....
dllaa..
dllaaaa
dllaaaa
dllaa..
dll....
d......
d......
d......
d......
d......
d......`);

export const CROWN = art(`
............
.....ll.....
.l...aa...l.
.a..laal..a.
.aa.aaaa.aa.
.aaaaaaaaaa.
.alaawwaala.
.aaaawwaaaa.
.aaaaaaaaaa.
.dddddddddd.
............
............`);

export const MEDAL = art(`
.ll......ll.
..ll....ll..
...ll..ll...
....dddd....
...aaaaaa...
..alaaaaaa..
..laawwaaa..
..aaawwaaa..
..aaawwaaa..
..aaaaaaaa..
...aaaaaa...
....dddd....`);

export const TROPHY = art(`
............
..llllllll..
.alaaaaaaaa.
a.laaaaaaa.a
a.laaaaaaa.a
.alaaaaaaaa.
...aaaaaa...
....aaaa....
.....aa.....
.....aa.....
...dddddd...
...dddddd...`);

export const GHOST = art(`
....llll....
..llllllll..
..llllllll..
.lkkllkklll.
.lkkllkklll.
.llllllllll.
.llllllllll.
.llllllllll.
.llllllllll.
.llllllllll.
.ll.lll.lll.
..l..l...l..`);

const COURSE_ICONS: Record<string, string[]> = {
  // Steps up to a flag: from the ground up.
  a2z: art(`
.........ww.
.........www
.........w..
.........w..
.......llll.
.......aaaa.
.....llaaaa.
.....aaaaaa.
...llaaaaaa.
...aaaaaaaa.
.llaaaaaaaa.
.aaaaaaaaaa.`),
  nc150: art(`
...llllll...
..l......l..
.l..aaaa..l.
l..a....a..l
l.a..ww..a.l
l.a.wwww.a.l
l.a.wwww.a.l
l.a..ww..a.l
l..a....a..l
.l..aaaa..l.
..l......l..
...llllll...`),
  nc250: art(`
............
.....ww.....
....wwww....
....wlwa....
...laalaa...
...laaaaa.w.
..laaaaaawww
..laaaaaalaa
.laaaaaalaaa
.laaaaaalaaa
laaaaaalaaaa
dddddddddddd`),
  blind75: art(`
......lll...
.....llll...
....llla....
...llla.....
..lllaaaaa..
.lllaaaaa...
.....aaa....
....aaa.....
....aa......
...aa.......
...a........
............`),
  csfund: art(`
...l.ll.l...
...l.ll.l...
..aaaaaaaa..
lla......all
..a.llll.a..
lla.lwwl.all
lla.lwwl.all
..a.llll.a..
lla......all
..aaaaaaaa..
...l.ll.l...
...l.ll.l...`),
  sysdesign: art(`
....llll....
....lwwl....
....llll....
.....dd.....
.....dd.....
.dddddddddd.
.dd......dd.
llll....llll
laal....laal
laal....laal
llll....llll
............`),
  aiml: art(`
.....ww.....
.....dd.....
..llllllll..
.laaaaaaaal.
.aaaaaaaaaa.
daawwaawwaad
daawkaawkaad
.aaaaaaaaaa.
.aaakkkkaaa.
.aaaaaaaaaa.
..dddddddd..
...dd..dd...`),
  // A loss curve coming down.
  mlcore: art(`
d...........
d.l.........
d.l.........
d.ll........
d..l........
d..ll.......
d...aa......
d....aaa....
d......aaaww
d.........ww
dddddddddddd
............`),
  behavioral: art(`
............
..llllllll..
.laaaaaaaal.
.aaaaaaaaaa.
.awwawwawwa.
.awwawwawwa.
.aaaaaaaaaa.
..aaaaaaaa..
...aaa......
...aa.......
...a........
............`),
  quant: art(`
.........l..
........aaa.
...l....aaa.
..aaa...aaa.
..aaa.w.aaa.
..aaawwwaaa.
...l.www.l..
.....www....
.....www....
......w.....
............
dddddddddddd`),
};

const CUSTOM_ICON = art(`
....llll....
....l..l....
.llllllllll.
.aaaaaaaaaa.
.aaaaaaaaaa.
.ddddwwdddd.
.aaaawwaaaa.
.aaaaaaaaaa.
.aaaaaaaaaa.
.dddddddddd.
............
............`);

export const courseIcon = (trackId: string) => COURSE_ICONS[trackId] ?? CUSTOM_ICON;
