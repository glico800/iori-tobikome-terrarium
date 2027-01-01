// ================= 生き物と 宝物の ドット絵 =================
// 1文字が 1つの 点。「.」は すきとおる。ふちどりは プログラムが 自動で つける。みんな 右を 向いている。
const IRO = { k:'#2a2233', w:'#ffffff', r:'#ef4b4b', o:'#ff9a3c', y:'#ffd84a', g:'#6cc24a', G:'#2f8f4e', b:'#4aa3ff', B:'#2f62b8', n:'#b9793f', N:'#8a4f2a', m:'#b4503a', p:'#ff9ec0', s:'#a9b4c4', S:'#66708a', l:'#ffe6c2', c:'#bfefff', v:'#a873e0' };

// 名前、動きかた（walk 歩く / hop はねる / fly 飛ぶ / swim 泳ぐ / ghost すりぬける）、速さ、ほしいもの、声 [波の形, はじめの高さ, おわりの高さ, 長さ, 回数]
// ほしいもの: soil土 sand砂 stone石 water水 grass草 flower花 tree木 moss苔 snow雪 lava溶岩 night夜 kinds生き物の種類
const IKIMONO = {
  A:{ n:'アリ', mv:'walk', sp:.55, need:{soil:300}, v:['square',900,1200,.04,3], d:`
.........m.
mm..m..mmm.
mmmmmmmmwm.
mmm.mm.mmm.
..m.m.m....`},
  B:{ n:'バッタ', mv:'hop', sp:.9, jp:2.5, need:{grass:60}, v:['sawtooth',2200,2600,.05,4], d:`
.......g...
........g.g
..G...gggg.
.GgG.ggggkg
Ggggggggggg
g..g.g.g...
g.g...g....`},
  C:{ n:'チョウ', mv:'fly', sp:.5, need:{flower:40}, v:['sine',1400,2000,.12,2], d:`
.oo...oo.
oyyo.oyyo
oyyyoyyyo
.oyykyyo.
..oykyo..
.oo.k.oo.`, e:`
...o.o...
..oyoyo..
..oyoyo..
..oykyo..
...oko...
....k....`},
  D:{ n:'ダンゴムシ', mv:'walk', sp:.3, need:{moss:60,soil:300}, v:['triangle',300,360,.06,4], d:`
...SSSS...
.SsSsSsSS.
SsSsSsSsSS
SsSsSsSswS
.s.s.s.s..`},
  E:{ n:'エビ', mv:'swim', sp:.5, need:{water:500,stone:100}, v:['square',600,1400,.06,2], d:`
.........r..
..rrrr..r.r.
.rpprprr.r..
rpr..rprkr..
rp....rrprrr
rrr...r.r...
rr..........`},
  F:{ n:'フクロウ', mv:'fly', sp:.6, need:{night:1,tree:200}, v:['sine',420,380,.3,2], d:`
.n......n.
.nnnnnnnn.
.nwwnnwwn.
.nwkoowkn.
.nnnoonnn.
nNllllllNn
nNllnlnlNn
nNlllnllNn
.nllllllnn
...o..o...`, e:`
nn......nn
nnnnnnnnnn
Nnwwnnwwnn
Nnwkoowknn
.nnnoonnn.
..llllll..
..llnlnl..
..lllnll..
...llll...
...o..o...`},
  G:{ n:'ゴリラ', mv:'walk', sp:.55, need:{tree:500}, v:['triangle',110,80,.1,5], d:`
.......SSSS..
......SSSSSS.
.....SSkllkS.
..SSSSSlllll.
.SSSSSSSllSS.
SSSSSSSSSSS..
SSSSSSSSSSSS.
SSSSSSSS.SSS.
SSSS.SSS.SSS.
.SSS.SSS.SSl.
.SSl.SSl.....`},
  H:{ n:'ホタル', mv:'fly', sp:.3, glow:1, need:{night:1,water:300}, v:['sine',1800,2400,.2,2], d:`
.cc....
cccc...
.SSSSr.
yyySSrk
yyySSr.`, e:`
.......
.......
.SSSSr.
yyySSrk
ccccSr.`},
  I:{ n:'イモムシ', mv:'walk', sp:.25, need:{tree:100}, v:['sine',300,500,.1,2], d:`
.........G.
.gG.gG.ggg.
gggggggggkg
gGggGggGggg
.n.n.n.n...`},
  J:{ n:'ジンベエザメ', mv:'swim', sp:.45, need:{water:4500}, v:['sine',180,90,.7,1], d:`
........B...............
........BB..............
B......BBBBBBBBBBB......
BB..BBBBBbwBBwbBwBBBBB..
.BBBBwBBwBBBwBBBBBwBBBB.
.BBBBBwBBBwBBBwBBwBBkBBB
BBwwBBBBBBBBBBBBBBBBBBBB
BB..wwwwwwwwwwwwwwwwwwk.
B.....wwwwBBwwwwwwwww...
...........BB...........`},
  K:{ n:'カエル', mv:'hop', sp:.9, jp:2.3, need:{water:400,grass:30}, v:['square',260,200,.11,2], d:`
......gg.gg.
.....gwkgwk.
..gggggggggg
.gGgGggggggg
gggggggrrrrr
gGggggllllg.
gg.ggllgg...
ggg.gg.ggg..`},
  L:{ n:'ライオン', mv:'walk', sp:.8, need:{sand:600,grass:60}, v:['sawtooth',170,80,.6,1], d:`
........NNNNN..
.......NNNNNNN.
N.....NNyyyyyN.
NN....NNykyykNN
.y....NNyyyyyNN
.yyyyyNNllkklNN
..yyyyyNNlrlNN.
..yyyyyyNNNNN..
..yyyyyyyyNy...
..yy.yy.yy.yy..
..yy.yy.yy.yy..`},
  M:{ n:'メダカ', mv:'swim', sp:.6, need:{water:300}, v:['sine',900,1500,.06,3], d:`
....oo....
o..ooooo..
ooooowooko
.ooooooooo
o..ollll..`},
  N:{ n:'ナメクジ', mv:'walk', sp:.14, need:{moss:120}, v:['sine',220,160,.35,1], d:`
.........v.v
.........v.v
...vvvv..vvv
.vvpvpvvvvkv
vvvvvvvvvvvv
llllllllllll`},
  O:{ n:'お化け', mv:'ghost', sp:.4, need:{night:1,stone:100}, v:['sine',500,900,.5,1], d:`
...wwww...
..wwwwww..
.wwwwwwww.
.wwwkwwkw.
.wwwkwwkw.
.wwpwwwwp.
wwwwwkkwww
.wwwwwwww.
.wwwwwwww.
.ww.ww.ww.`, e:`
...wwww...
..wwwwww..
.wwwwwwww.
.wwwkwwkw.
.wwwkwwkw.
.wwpwwwwp.
wwwwwkkwww
.wwwwwwww.
.wwwwwwww.
.w.ww.ww..`},
  P:{ n:'ペンギン', mv:'walk', sp:.4, need:{snow:400}, v:['square',520,700,.09,2], d:`
..BBBB..
.BBBBBB.
.BBBwkw.
.BBwwwoo
BBBwwww.
BBwwwwwB
BBwwwwwB
BBwwwww.
.Bwwwww.
..oo.oo.`},
  Q:{ n:'女王バチ', mv:'fly', sp:.7, need:{flower:120}, v:['sawtooth',240,260,.35,1], d:`
........y.y
..cc.cc.yyy
.cccccc.ooo
..cccc.oooo
kyykyykoowk
.ykyykyoooo
..kyyky.oo.`, e:`
........y.y
........yyy
........ooo
.......oooo
kyykyykoowk
.cccccyoooo
..cccky.oo.`},
  R:{ n:'リス', mv:'hop', sp:1, jp:1.7, need:{tree:250}, v:['square',1300,1700,.04,4], d:`
.nnn.......
nnonn...n..
nonnn..nnn.
nonn..nnkno
nnonnnnnnnn
.nonnnllnn.
..nnnnlln..
...nnnnnn..
...nn..nn..`},
  S:{ n:'サメ', mv:'swim', sp:.9, need:{water:2500}, v:['sawtooth',120,300,.35,1], d:`
.......s........
......sss.......
s....sssss......
ss.sssssssssss..
.sssssssssssskss
ssssssssssssssss
s..wwwwwwwwrrr..
.......ss.ww....`},
  T:{ n:'トカゲ', mv:'walk', sp:1, need:{stone:200,sand:200}, v:['square',700,1000,.05,2], d:`
..........ggg..
...gggggggggkg.
gggGgGgGggggggg
g..gllllllg.rr.
...g.g...g.g...`},
  U:{ n:'ウサギ', mv:'hop', sp:1, jp:2.7, need:{grass:100,flower:20}, v:['sine',900,1400,.08,2], d:`
.....wp.wp
.....wp.wp
.....wp.wp
.....wwwww
.....wwkwr
..wwwwwwww
.wwwwwwww.
wwwwwwwww.
wwwwwwwww.
.www..www.`},
  V:{ n:'ヴェロキラプトル', mv:'walk', sp:1.2, need:{lava:150,tree:200}, v:['sawtooth',500,180,.4,1], d:`
............GGGG.
...........GGwkGG
...........GGGGGG
...........GGww..
G.........GGGGG..
GGG...GGGGGGG....
.GGGGGGoGoGGGg...
...GGGoGoGGG.G...
.....GGGGGG......
.....GG..GG......
.....GGG.GGG.....`},
  W2:{ n:'ワニ', mv:'walk', sp:.5, need:{water:800,sand:400}, v:['sawtooth',100,70,.5,1], d:`
..............gg....
...G.G.G.G.G.gwkg...
..GgGgGgGgGggggggggg
gggggggggggggggggggg
gggggggggggggwrwrwr.
.ggllllllllggggggggg
....gg....gg........`},
  W:{ n:'わらじ虫', mv:'walk', sp:.75, jp:2.4, climb:1, need:{}, v:['triangle',420,620,.05,5], d:`
......SsSsSsS.......
...SsSsSsSsSsSsSS.s.
.SsSsSsSsSsSsSsSSSs.
sSsSsSsSsSsSsSsSSwkS
.SsSsSsSsSsSsSsSSSSS
s.l.l.l.l.l.l.l.....
.l.l.l.l.l.l.l......`, e:`
......SsSsSsS.....s.
...SsSsSsSsSsSsSSs..
.SsSsSsSsSsSsSsSSS..
.SsSsSsSsSsSsSsSSwkS
sSsSsSsSsSsSsSsSSSSS
s..l.l.l.l.l.l.l....
..l.l.l.l.l.l.l.....`},
  K2:{ n:'カブトムシ', mv:'walk', sp:.45, climb:1, need:{tree:150}, v:['square',200,240,.1,3], d:`
...........N.N
............N.
..NNNNN....N..
.NnNNNNNN.N...
NnNNNNNNNNNN..
NNNNNNNNNNkNNN
.NNNNNNNNNN...
..N.N..N.N....`},
  K3:{ n:'カマキリ', mv:'walk', sp:.35, climb:1, need:{grass:120}, v:['sawtooth',900,700,.08,2], d:`
........g.g.
.......gggg.
......gkggkg
.......ggg..
.......gg.g.
......ggggg.
....GGgg..g.
..GGGGgg....
GGGGGgg.....
..g..g.g....
.g...g..g...`},
  K4:{ n:'クラゲ', mv:'swim', sp:.25, need:{water:1200}, v:['sine',700,500,.4,1], d:`
...vvvv...
.vvvwwvvv.
vvvvvvvvvv
vvvvvkvvkv
pvpvpvpvpv
.p..p..p..
.p.p..p...
..p.p..p..`},
  T2:{ n:'テントウムシ', mv:'fly', sp:.45, need:{flower:30}, v:['sine',1600,2000,.05,3], d:`
..rrrr...
.rkrrkrk.
rrrkrrkkk
rkrrkrkwk
.k.k..k..`, e:`
cc..cc...
.ccccc.k.
.rrrrrkkk
rkrrkrkwk
.k.k..k..`},
  T3:{ n:'トンボ', mv:'fly', sp:1, need:{water:300,grass:60}, v:['sawtooth',150,160,.2,1], d:`
......cc.cc....
.......ccc..gg.
rrrrrrrrrrrrgkg
.......ccc..gg.
......cc.cc....`, e:`
...............
......ccccc.gg.
rrrrrrrrrrrrgkg
......ccccc.gg.
...............`},
  T4:{ n:'タコ', mv:'swim', sp:.45, need:{water:800,stone:200}, v:['sine',300,700,.15,2], d:`
...rrrrr...
..rrrrrrr..
..rrrrrrr..
..rrwkrwk..
..rrrrroo..
.rrrrrrrrr.
rr.rr.rr.rr
r..r..r...r
.r..r..r.r.`},
  I2:{ n:'イルカ', mv:'swim', sp:1.1, need:{water:2000}, v:['sine',1800,3000,.12,3], d:`
.......bb.........
......bbb.........
b...bbbbbbbbbb....
bb.bbbbbbbbbbbbb..
.bbbbbbbbbbbbkbbbb
bbbwwwwwwwwwwwww..
b....wwwbbwww.....
.........bb.......`},
  U2:{ n:'ウミガメ', mv:'swim', sp:.4, need:{water:800,sand:300}, v:['triangle',240,300,.2,2], d:`
....GGGGG......
..GGgGgGgG.....
.GgGgGgGgGG.ggg
GGGGGGGGGGGgggkg
.llllllllllggggg
gg..gg...ggg....
....ggg...ggg...`},
  U3:{ n:'馬', mv:'walk', sp:1.3, jp:2.8, need:{grass:180}, v:['sawtooth',900,400,.45,1], d:`
............N.n..
...........NNnnn.
..........NNnnkn.
..........NNnnnnn
N........NNnnn.nl
NNnnnnnnnNNnnn...
N.nnnnnnnnnnn....
N.nnnnnnnnnnn....
..nnnnnnnnnn.....
..nn.nn.nn.nn....
..nn.nn.nn.nn....
..NN.NN.NN.NN....`},
  N2:{ n:'猫', mv:'walk', sp:.8, jp:2.6, need:{house:200}, v:['triangle',700,1000,.25,1], d:`
.........o..o
o........oooo
.o......ookok
.o......oowpw
.oooooooooow.
..oyooyooooo.
..ooooooooo..
..oo.oo.oo...
..ww.ww.ww...`},
  P2:{ n:'パトカー', mv:'walk', car:1, sp:1.5, need:{road:120,house:200}, v:['square',950,700,.25,4], d:`
......rrr.........
....wwwwwwww......
...wccwwccccw.....
..wcccwwcccccw....
wwwwwwwwwwwwwwwww.
wwwwwwwwwwwwwwwwwy
kkkkkkkkkkkkkkkkkk
kkSSSkkkkkkkSSSkkk
..SsS.......SsS...
...S.........S....`},
  B2:{ n:'バス', mv:'walk', car:1, sp:1, need:{road:120}, v:['square',330,330,.3,2], d:`
.oooooooooooooooooooo.
ooooooooooooooooooooooo
occcocccocccocccoccccco
occcocccocccocccoccccco
occcocccocccocccoccccco
ooooooooooooooooooooooo
wwwwwwwwwwwwwwwwwwwwwwy
oooSSSooooooooooSSSoooo
...SsS..........SsS....
....S............S.....`},
  D2:{ n:'ダンプカー', mv:'walk', car:1, sp:.9, need:{road:60,soil:500}, v:['sawtooth',90,80,.5,2], d:`
...nnnnnnn...yyyy..
yynnnnnnnnny.yccyy.
yyyyyyyyyyyy.yccccy
.yyyyyyyyyyy.yccccy
..yyyyyyyyy.yyyyyyy
SSSSSSSSSSSSyyyyyyw
.SSSS.SSSS...SSSS..
.SssS.SssS...SssS..
..SS...SS.....SS...`},
  S2:{ n:'消防車', mv:'walk', car:1, sp:1.3, need:{road:120,lava:60}, v:['sine',500,900,.45,3], d:`
wwwwwwwwwwwwwwww.b...
.w.w.w.w.w.w.w.rrrrr.
rrrrrrrrrrrrrrrrcccrr
rrrrrrrrrrrrrrrrccccr
rsssrsssrsssrrrrccccr
rsssrsssrsssrrrrrrrrr
wwwwwwwwwwwwwwwwwwwwy
rrrSSSrrrrrrrrSSSrrrr
...SsS........SsS....
....S..........S.....`},
  C2:{ n:'スポーツカー', mv:'walk', car:1, sp:2.2, need:{road:60}, v:['sawtooth',120,420,.5,1], d:`
b......bbbbb........
bbb..bbbccccb.......
bbbbbbbbbbbbbbbbbb..
bbbbbbbbbbbbbbbbbbby
BBBSSSBBBBBBBBSSSBBB
...SsS........SsS...
....S..........S....`},
  Q2:{ n:'救急車', mv:'walk', car:1, sp:1.4, need:{road:120,house:300}, v:['square',960,770,.35,4], d:`
..rr...............
.wwwwwwwwwwwwwww...
wwwwwwwwwwwwwcccw..
wwwrrwwwwwwwwccccw.
wwrrrrwwwwcccccccww
wwwrrwwwwwwwwwwwwww
rrrrrrrrrrrrrrrrrry
wwSSSwwwwwwwwSSSwww
..SsS........SsS...
...S..........S....`},
  X:{ n:'宇宙人 X', mv:'fly', sp:.9, need:{kinds:15}, v:['sine',600,1800,.25,3], d:`
.....ccc.....
....cgggc....
...cgkgkgc...
...cgggggc...
.sssssssssss.
svsysvsysvsys
.sssssssssss.
...y..y..y...`, e:`
.....ccc.....
....cgggc....
...cgkgkgc...
...cgggggc...
.sssssssssss.
sysvsysvsysvs
.sssssssssss.
.............`},
  Y:{ n:'ヤドカリ', mv:'walk', sp:.3, need:{sand:300,water:300}, v:['triangle',800,600,.06,2], d:`
..ppp......
.plllp.r.r.
pllpllpw.w.
plpplppk.k.
pllplprrrr.
.ppppprrrrr
..r.r.r..rr
.r.r.r.....`},
  Z:{ n:'ゾウ', mv:'walk', sp:.4, need:{water:1000,grass:150}, v:['sawtooth',350,900,.5,1], d:`
.............ssss...
....sssssssssssssss.
..ssssssssSSSssssss.
.sssssssssSSSSsskss.
sssssssssSSSSSssssss
sssssssssSSSSsssssss
sssssssssssSSsswwsss
s.ssssssssssss.ww.ss
s.sssssssssss.....ss
..ssss..ssss......ss
..ssss..ssss.....sss
..ssss..ssss........
..SSSS..SSSS........`},
};
const NEEDS = { soil:'土', sand:'砂', stone:'石', water:'水', grass:'草', flower:'花', tree:'木', moss:'苔', snow:'雪', lava:'溶岩', night:'夜', road:'道路', house:'家', kinds:'生き物の種類' };

// 探検する 人。d=立つ e=歩く
const HITO = { d:`
..yyy..
.yyyyy.
yyyyyyy
.lllkl.
.lllll.
nrrrrr.
nrrrrl.
.bbbb..
.b..b..`, e:`
..yyy..
.yyyyy.
yyyyyyy
.lllkl.
.lllll.
nrrrrr.
nrrlrr.
.bbbb..
..bb...` };

// 同じ 文字の キーには、なん種類か 入っている（W = わらじ虫と ワニ）
const KEYS = {}; for (const k in IKIMONO) (KEYS[k[0]] ||= []).push(k);

const TAKARA = [
  ['金のわらじ虫',`
...oyoyoy.y.
.oyoyoyoyoy.
yoyoyoyoyykw
yoyoyoyoyyyy
.y.y.y.y.y..`],  ['王冠',`
y..y..y
yy.y.yy
yyyyyyy
yryyyry
yyyyyyy`],['ダイヤ',`
.ccccc.
cwcbcbc
ccbcbcc
.cbcbc.
..cbc..
...c...`],['金のうんち',`
...y...
..yyw..
..ooo..
.yyywy.
.ooooo.
yyyyyyw
ooooooo`],['恐竜のたまご',`
..ll..
.lgll.
llllgl
lgglll
llllgl
.lgll.`],['化石',`
.wwww...
wkwwww.w
wwwwwwww
.w.w.w.w`],['金のカギ',`
.yy.....
y..yyyyy
y..y.y.y
.yy..y.y`],['貝がら',`
..ppp..
.pwpwp.
pwpwpwp
pwpwpwp
.ppppp.
..ppp..`],['伝説の剣',`
......w
.....ws
....ws.
y..ws..
.yws...
.ny....
n..y...`],['ロボット',`
...r...
.sssss.
.sbsbs.
.sssss.
rsssssr
.sssss.
.S...S.`],['ふしぎな壺',`
.vvvv.
..vv..
.vyyv.
vyvvyv
vvyyvv
.vvvv.`],['星のかけら',`
...y...
..yyy..
yyywyyy
.ywyyy.
.yyyyy.
.y...y.`],['ルビーの指輪',`
..rrr..
..rpr..
.yyryy.
y.....y
y.....y
.yyyyy.`],['なぞの手紙',`
wwwwwww
wswwwsw
wwsrsww
wwwrwww
wwwwwww`]];

// 文字の 絵を canvas に する（まわりに 1点の ふちどり）
function yaku(text, legs) {
  const a = text.trim().split('\n'), w = Math.max(...a.map(r => r.length)), h = a.length, c = document.createElement('canvas'), q = c.getContext('2d');
  c.width = w + 2; c.height = h + 2;
  const on = (x, y) => { const s = a[y] || ''; if (legs && y === h - 1) x += 1; return s[x] && s[x] !== '.' ? s[x] : 0; };
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const p = on(x, y); if (p) q.fillStyle = IRO[p]; else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) q.fillStyle = IRO.k; else continue; q.fillRect(x + 1, y + 1, 1, 1); }
  return c;
}
for (const k in IKIMONO) { const a = IKIMONO[k]; a.f = [yaku(a.d), yaku(a.e || a.d, !a.e && !a.car && a.mv !== 'swim')]; a.w = a.f[0].width; a.h = a.f[0].height; a.pic = a.f[0].toDataURL(); }
HITO.f = [yaku(HITO.d), yaku(HITO.e)];
TAKARA.forEach(t => { t.f = yaku(t[1]); t.pic = t.f.toDataURL(); });
