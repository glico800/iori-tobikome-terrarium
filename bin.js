// ================= 瓶の 中の 世界 =================
// 瓶の 中は 小さな ます目。1つの ますに、土や 水が 1つぶ 入る。1つぶずつ「下が あいていたら 落ちる」などの きまりで 動かす。
const BW = 264, BH = 140, N = BW * BH;
const AIR = 0, SOIL = 1, SAND = 2, STONE = 3, WATER = 4, SNOW = 5, LAVA = 6, STEAM = 7, SEED = 8, TSEED = 9, SPORE = 10, MOSS = 11, GRASS = 12, STEM = 13, FLOWER = 14, WEED = 15, WOOD = 16, LEAF = 17, ROAD = 18, HOUSE = 19, WALL = 20;
// それぞれの 色（16こ。つぶごとに ちがう 色に して、ざらざらに 見せる）
const ramp = (...a) => Array.from({ length: 16 }, (_, i) => a[i % a.length]);
const COLOR = [];
COLOR[SOIL] = ramp('#7a4a2e', '#6f4229', '#855233', '#7a4a2e', '#66402a', '#7d4d30', '#91603d'); COLOR[SAND] = ramp('#f0cf7e', '#e8c26c', '#f6da92', '#efcb76', '#dfb661'); COLOR[STONE] = ramp('#8b93a3', '#7f8798', '#969eae', '#868e9f', '#747c8e');
COLOR[WATER] = ramp('#3d9fe8'); COLOR[SNOW] = ramp('#ffffff', '#f1f8ff', '#e3f0fb', '#ffffff'); COLOR[LAVA] = ramp('#ff6a1f', '#ff8a2a', '#ffb13b', '#f4511e'); COLOR[STEAM] = ramp('#e8f4f8'); COLOR[SEED] = ramp('#4b3a1e', '#f6e6a8'); COLOR[TSEED] = ramp('#5b3212'); COLOR[SPORE] = ramp('#9bd14b');
COLOR[MOSS] = ramp('#6fae3a', '#82c046', '#5d9a31', '#77b73f', '#94cf56'); COLOR[GRASS] = ramp('#58b83f', '#46a437', '#6fcb4c', '#3f9a3b'); COLOR[STEM] = ramp('#3f9a3b', '#4aa842');
COLOR[FLOWER] = ['#ff5d7d', '#ff8fa8', '#ffffff', '#e9eefc', '#ffb52e', '#ffd05c', '#b57bf0', '#cfa2ff', '#ff7ac4', '#ffa6da', '#5aa6ff', '#8fc5ff', '#ffe14d', '#ffe14d', '#ffe14d', '#ffe14d'];
COLOR[WEED] = ramp('#1f9a72', '#178562', '#2bb385'); COLOR[WOOD] = ramp('#8a5a34', '#7b4e2c', '#99683e', '#70462a');
COLOR[LEAF] = ['#3fa34a', '#2f8f43', '#56b954', '#49ad4d', '#ffb0cf', '#ff9ac0', '#ffc9df', '#ffd9e8', '#ff9a3c', '#f4742e', '#ffbf4d', '#e65a2c', '#1f7a55', '#17694a', '#2a8d62', '#e8413c'];   // 0緑 4桜 8もみじ 12もみの木 15実
COLOR[ROAD] = ramp('#4a4f5c', '#454a57', '#515664', '#ffffff'); COLOR[HOUSE] = ['#fff4de', '#f4b6a0', '#a9d3e8', '#d9784f', '#c9473f', '#39518c', '#ffe27a', '#8fd0ec', '#8a5a34', '#3d4356', '#b9c0cc', '#ffffff', '#57a06a', '#57a06a', '#57a06a', '#57a06a'];
// 昼の 色と 夜の 色。夜は 青っぽく 暗くする（溶岩と 家の 明かりは そのまま）
const PAL = new Uint32Array(21 * 16), PALN = new Uint32Array(21 * 16);
COLOR.forEach((a, t) => a.forEach((c, i) => { const n = parseInt(c.slice(1), 16), A = (t === WATER ? 190 : t === STEAM ? 130 : 255) << 24, R = n >> 16, G = n >> 8 & 255, B = n & 255, lit = t === LAVA || (t === HOUSE && i === 6);
  PAL[t * 16 + i] = A | B << 16 | G << 8 | R; PALN[t * 16 + i] = lit ? PAL[t * 16 + i] : A | Math.min(255, B * .62 + 30) << 16 | (G * .46 + 10) << 8 | (R * .4 + 10); }));

let T = new Uint8Array(N), C = new Uint8Array(N), M = new Uint8Array(N);   // なにが あるか、色の 番号、もう 動いたか
let plants = [], simN = 0;                                                  // のびている とちゅうの 植物
const rnd = Math.random, ri = (a, b) => a + (rnd() * (b - a + 1) | 0), at = (x, y) => (y | 0) * BW + (x | 0);

// 瓶の 形。上に 口が ある
const NECK = 50, TOP = 12;
function inside(x, y) {
  if (y < 1 || y > BH - 3) return false; const cx = BW / 2 - .5, dx = Math.abs(x - cx);
  if (y < TOP + 3 && dx < NECK) return true; if (y < TOP || dx > BW / 2 - 4) return false;
  const corner = (r, ty) => { const ex = dx - (BW / 2 - 4 - r); return ex > 0 && ty < r && ex * ex + (r - ty) * (r - ty) > r * r; };
  return !corner(34, y - TOP) && !corner(26, BH - 3 - y);
}
const IN = new Uint8Array(N); for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) IN[y * BW + x] = inside(x, y) ? 1 : 0;
function clearBin() { for (let i = 0; i < N; i++) { T[i] = IN[i] ? AIR : WALL; C[i] = 0; } plants = []; }

const isSolid = t => t === SOIL || t === SAND || t === STONE || t === SNOW || t === MOSS || t === ROAD || t === WALL, isGround = t => t === SOIL || t === SAND || t === STONE || t === MOSS || t === SNOW;
const isSoft = t => t === GRASS || t === STEM || t === FLOWER || t === WEED, isPlant = t => t >= GRASS && t <= LEAF;
const solid = (x, y) => x < 0 || y < 0 || x >= BW || y >= BH || isSolid(T[at(x, y)]), wet = (x, y) => x >= 0 && y >= 0 && x < BW && y < BH && (T[at(x, y)] === WATER || T[at(x, y)] === WEED);
function put(x, y, t, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= BW || y >= BH) return false; const i = y * BW + x, o = T[i]; if (o === AIR || o === WATER || o === STEAM || (isSoft(o) && !isSoft(t))) { T[i] = t; C[i] = c; return true; } return o === t; }

// ますの 中身を 入れかえる
let stamp = 1;
function swap(i, j) { const t = T[i], c = C[i]; T[i] = T[j]; C[i] = C[j]; T[j] = t; C[j] = c; M[i] = M[j] = stamp; }
function fall(i, through, slide) {          // 落ちる。だめなら ななめ下へ
  const b = T[i + BW]; if (isSoft(b) && through) { T[i + BW] = AIR; swap(i, i + BW); return true; }
  const ok = t => t === AIR || t === STEAM || (through && t === WATER);
  if (ok(b)) { if (b !== WATER || rnd() < .5) swap(i, i + BW); return true; }
  if (rnd() < slide[0]) { const s = rnd() < .5 ? 1 : -1; for (const d of [s, -s]) if (ok(T[i + d]) && ok(T[i + BW + d]) && (slide[1] < 2 || (i + 2 * BW + d < N && ok(T[i + 2 * BW + d])))) { swap(i, i + BW + d); return true; } }
  return false;
}
const S1 = [1, 1], S2 = [.5, 2], S0 = [0, 1];
function step() {
  stamp = stamp % 250 + 1; simN++;
  for (let y = BH - 2; y > 0; y--) { const rev = rnd() < .5; for (let q = 1; q < BW - 1; q++) {
    const x = rev ? BW - 1 - q : q, i = y * BW + x, t = T[i]; if (t === AIR || t === WALL || t === STONE || t >= GRASS || M[i] === stamp) continue;
    if (t === SOIL) fall(i, true, S2); else if (t === SAND) fall(i, true, S1);
    else if (t === WATER) { if (!fall(i, false, S1)) flow(i, 6); }
    else if (t === SNOW) { if (T[i + BW] === WATER) { if (rnd() < .01) T[i] = WATER; } else if (rnd() < .5) fall(i, false, S2); }
    else if (t === LAVA) { if (rnd() < .02) C[i] = ri(0, 3); hot(i); if (T[i] === LAVA && rnd() < .3 && !fall(i, false, S1)) flow(i, 1); }
    else if (t === STEAM) { if (rnd() < .012) T[i] = rnd() < .35 ? WATER : AIR; else { const j = i - BW + ri(-1, 1); if (T[j] === AIR) swap(i, j); } }
    else if (t === SEED || t === TSEED) { if (!fall(i, true, S0) || isGround(T[i + BW])) { if (isGround(T[i + BW]) || isPlant(T[i + BW]) || T[i + BW] === WALL) { if (rnd() < .1) sprout(x, y, t); } } }
    else if (t === SPORE) { const b = [1, -1, BW, -BW].find(d => T[i + d] === SOIL || T[i + d] === STONE || T[i + d] === SAND || T[i + d] === WOOD); if (b) { T[i] = AIR; plants.push({ k: 'moss', x, y, n: 0, max: 14 }); } else if (!fall(i, true, S1) && rnd() < .05) T[i] = AIR; }
    else if (t === MOSS) { if (T[i + BW] === AIR && T[i - 1] === AIR && T[i + 1] === AIR) fall(i, true, S0); }
  } }
  if (simN % 3 === 0) plants = plants.filter(p => GROW[p.k](p, p.n++));
  if (simN % 50 === 0) droop();
}
function flow(i, far) {                     // 水と 溶岩は 横へも 流れる
  let d = C[i] & 8 ? 1 : -1; if (T[i + d] !== AIR) { d = -d; C[i] ^= 8; if (T[i + d] !== AIR) return; }
  let j = i; for (let n = 0; n < far && T[j + d] === AIR; n++) { j += d; if (T[j + BW] === AIR) break; } swap(i, j);
}
let hissed = 0;
function hot(i) {                           // 溶岩が さわった もの
  for (const d of [1, -1, BW, -BW]) { const t = T[i + d];
    if (t === WATER) { T[i + d] = STEAM; T[i] = STONE; C[i] = ri(0, 15); hissed = 1; return; }
    if (t === SNOW) T[i + d] = WATER; else if (isPlant(t) && rnd() < .2) { T[i + d] = STEAM; hissed = 1; } else if (t === MOSS) T[i + d] = SOIL; else if (t === SEED || t === TSEED || t === SPORE) T[i + d] = AIR; }
}

// ---- 植物。落ちた 場所で ちがうものに 育つ ----
function sprout(x, y, t) {
  const i = y * BW + x, g = T[i + BW], deep = T[i - BW] === WATER; T[i] = deep ? WATER : AIR; if (!isGround(g)) return;
  if (t === SEED) {
    if (deep) { if (!near(x, y, 2, WEED)) plants.push({ k: 'weed', x, y, n: 0, max: ri(8, 30), a: rnd() * 6 }); return; }
    if (near(x, y - 1, 1, STEM) || near(x, y - 1, 1, WOOD)) return;
    if (g === SAND && rnd() < .3) { if (!near(x, y - 2, 6, WOOD) && !near(x, y - 2, 6, STEM)) plants.push({ k: 'cactus', x, y, n: 0, max: ri(9, 17), a: ri(3, 5), b: ri(4, 7) }); return; }
    if (rnd() < .42) { if (!near(x, y - 3, 3, STEM)) plants.push({ k: 'flower', x, y, n: 0, max: ri(5, 13), c: ri(0, 5) * 2, a: rnd() * 6 }); }
    else if (T[i - BW] !== GRASS) plants.push({ k: 'grass', x, y, n: 0, max: ri(3, 8), a: rnd() < .5 ? -1 : 1, c: ri(0, 15) });
  } else { if (deep || near(x, y - 4, 9, WOOD)) return; const kind = g === SAND ? 'palm' : g === SNOW ? 'pine' : 'tree'; plants.push({ k: kind, x, y, n: 0, max: ri(17, 32), c: [0, 0, 0, 4, 8][ri(0, 4)], a: rnd() * 6, f: rnd() < .4, blobs: [] }); }
}
const near = (x, y, r, t) => { for (let d = -r; d <= r; d++) if (T[at(Math.max(0, Math.min(BW - 1, x + d)), Math.max(0, y))] === t) return true; return false; };
const blob = (x, y, r, c, f) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v * 1.5 <= r * r + rnd() * 3) { const k = f && rnd() < .035 ? 15 : c + (v < -r * .25 ? ri(2, 3) : ri(0, 1)); const X = x + u | 0, Y = y + v | 0; if (X > 0 && Y > 0 && X < BW && Y < BH && T[at(X, Y)] !== LEAF) put(X, Y, LEAF, k); } };
const GROW = {                               // true を 返す あいだ のび続ける
  grass: (p, n) => n < p.max && put(p.x + (n > p.max * .6 ? p.a : 0), p.y - n, GRASS, p.c),
  weed: (p, n) => { const x = Math.round(p.x + Math.sin(n * .5 + p.a)), i = at(x, p.y - n); if (n >= p.max || T[i] !== WATER || T[i - BW] !== WATER) return false; T[i] = WEED; C[i] = ri(0, 15); return true; },
  flower: (p, n) => { const x = p.x + Math.round(Math.sin(n * .3 + p.a) * .6), y = p.y - n; if (n < p.max) { if (n === 3) put(x + (p.c & 2 ? 1 : -1), y, STEM, 1); return put(x, y, STEM, 0); }
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (Math.abs(u) + Math.abs(v) < 4) put(x + u, y + v - 1, FLOWER, u || v ? p.c + (v < 0 ? 1 : 0) : 12); return false; },
  cactus: (p, n) => { if (n >= p.max) return false; for (let u = -1; u <= 1; u++) put(p.x + u, p.y - n, STEM, u < 0 ? 1 : 0); if (n === p.a) for (let u = 2; u < 5; u++) put(p.x + u, p.y - n, STEM, 0); if (n > p.a && n < p.a + 5) put(p.x + 4, p.y - n, STEM, 1); if (n === p.b) for (let u = 2; u < 5; u++) put(p.x - u, p.y - n, STEM, 0); if (n > p.b && n < p.b + 4) put(p.x - 4, p.y - n, STEM, 1); if (n === p.max - 1) put(p.x, p.y - n - 1, FLOWER, 8); return true; },
  tree: (p, n) => { const x = p.x + Math.round(Math.sin(n * .11 + p.a) * 1.6), y = p.y - n;
    if (n < p.max) { const w = n < 2 ? 2 : n < p.max * .6 ? 1 : 0; let ok = false; for (let u = -w; u <= w + (w ? 0 : 1); u++) ok = put(x + u, y, WOOD, ri(0, 15)) || ok; if (!ok) return false; if (n > p.max * .45 && n % 5 === 0) { const d = n % 2 ? 1 : -1; for (let u = 1; u < 7; u++) put(x + d * u, y - u * .6, WOOD, 1); p.blobs.push([x + d * 7, y - 4, ri(4, 6)]); } if (n === p.max - 1) p.blobs.push([x, y - 2, ri(7, 9)], [x - 5, y + 1, 5], [x + 5, y + 1, 5]); return true; }
    const b = p.blobs.shift(); if (!b) return false; blob(b[0], b[1], b[2], p.c, p.f && !p.c); return true; },
  pine: (p, n) => { const h = p.max; if (n < 5) { for (let u = 0; u < 2; u++) put(p.x + u, p.y - n, WOOD, ri(0, 15)); return true; } if (n >= h) return false; const w = Math.round((h - n) * .36 * (1 - ((n - 5) % 6) / 9)); for (let u = -w; u <= w + 1; u++) put(p.x + u, p.y - n, LEAF, 12 + ri(0, 2)); return true; },
  palm: (p, n) => { const s = Math.sin(p.a) > 0 ? 1 : -1, x = p.x + Math.round(s * n * n / 130), y = p.y - n; if (n < p.max) { put(x, y, WOOD, n % 3 ? 0 : 3); put(x + 1, y, WOOD, n % 3 ? 2 : 3); return true; }
    for (const [dx, up] of [[1, .5], [-1, .5], [1, 1.1], [-1, 1.1]]) for (let u = 0; u < 12; u++) { const yy = y - up * u + u * u * .085; put(x + dx * u, yy, LEAF, ri(0, 2)); put(x + dx * u, yy + 1, LEAF, 1); } put(x - 1, y + 2, LEAF, 9); put(x + 2, y + 2, LEAF, 9); return false; },
  moss: (p, n) => { if (n >= p.max) return false; for (let k = 0; k < 3; k++) { const x = p.x + ri(-4, 4), y = p.y + ri(-3, 4); if (x < 1 || y < 1 || x >= BW - 1 || y >= BH - 1) continue; const i = y * BW + x, t = T[i]; if ((t === SOIL || t === STONE || t === SAND) && (T[i - BW] === AIR || T[i - 1] === AIR || T[i + 1] === AIR || T[i - BW] === WATER || T[i + BW] === AIR)) { T[i] = MOSS; C[i] = ri(0, 15); } } return true; },
};
// 根っこが なくなった 植物は 消える（地面から たどって、とどかない ところを 消す）
let leaves = [];
function droop() {
  const ok = new Uint8Array(N), q = []; for (let i = BW; i < N - BW; i++) if (isPlant(T[i]) && (isGround(T[i + BW]) || isGround(T[i - 1]) || isGround(T[i + 1]))) { ok[i] = 1; q.push(i); }
  while (q.length) { const i = q.pop(); for (const d of [1, -1, BW, -BW, BW + 1, BW - 1, -BW + 1, -BW - 1]) { const j = i + d; if (!ok[j] && isPlant(T[j])) { ok[j] = 1; q.push(j); } } }
  for (let i = 0; i < N; i++) if (isPlant(T[i]) && !ok[i]) { if (rnd() < .15 && leaves.length < 60) leaves.push([i % BW, i / BW | 0, PAL[T[i] * 16 + C[i]]]); T[i] = T[i] === WEED || T[i - 1] === WATER ? WATER : AIR; }
}
// なにが どれだけ あるか
function census() { const n = new Uint32Array(21); for (let i = 0; i < N; i++) n[T[i]]++; return { soil: n[SOIL], sand: n[SAND], stone: n[STONE], water: n[WATER] + n[WEED], grass: n[GRASS], flower: n[FLOWER], tree: n[WOOD] + n[LEAF], moss: n[MOSS], snow: n[SNOW], lava: n[LAVA], road: n[ROAD], house: n[HOUSE] }; }

// 保存。同じものが 続くところを まとめて 短くする
function pack() { const o = []; let v = -1, n = 0; for (let i = 0; i < N; i++) { const q = T[i] * 16 + (T[i] >= GRASS && T[i] < WALL ? C[i] & 15 : 0); if (q === v) n++; else { if (n) o.push(v, n); v = q; n = 1; } } o.push(v, n); return o; }
function unpack(o) { let i = 0; for (let k = 0; k < o.length; k += 2) for (let n = o[k + 1]; n-- && i < N; i++) { const t = o[k] >> 4; T[i] = IN[i] ? (t < WALL ? t : AIR) : WALL; C[i] = t >= GRASS ? o[k] & 15 : ri(0, 15); } plants = []; }

// ---- 家を 1けん 建てる。x, y の 下の 地面に のせる ----
function house(x, y, kind = ri(0, 2)) {
  x |= 0; y = Math.max(4, y | 0); while (y < BH - 3 && !solid(x, y)) y++;
  const w = kind === 1 ? ri(7, 9) : ri(8, 11), h = kind === 1 ? ri(28, 48) : ri(11, 14), c = kind === 1 ? [10, 2, 0][ri(0, 2)] : ri(0, 3), roof = ri(4, 5), s = (u, v, k) => { if (put(x + u, y - v, HOUSE, k)) C[at(x + u, y - v)] = k; };
  for (let u = -w; u <= w; u++) for (let v = -6; v <= 0; v++) if (v < 0 && !solid(x + u, y - v)) s(u, v, 10);          // でこぼこの 地面でも うかないように、足もとを うめる
  for (let u = -w; u <= w; u++) for (let v = 1; v <= h; v++) s(u, v, Math.abs(u) === w ? 9 : c);
  if (kind === 1) { for (let v = 9; v < h - 3; v += 6) for (let u = -w + 2; u < w - 2; u += 4) { const k = rnd() < .6 ? 6 : 7; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s(u + a, v + b, k); } for (let u = -w; u <= w; u++) s(u, h + 1, 9); }
  else { for (let v = 0; v <= 7; v++) for (let u = -w - 2 + v * (w / 8); u <= w + 2 - v * (w / 8); u++) s(Math.round(u), h + 1 + v, roof); for (const u of [-w + 3, w - 6]) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) s(u + a, 6 + b, 6); }
  for (let u = -1; u <= 1; u++) for (let v = 1; v <= 5; v++) s(u, v, 8);
}

// ================= バイオームセット =================
const FLOOR = BH - 3, wave = (x, a, b, c) => Math.sin(x / a + c) * b;
function ground(f) { for (let x = 0; x < BW; x++) { const L = f(x); let y = FLOOR; for (const [t, n] of L) for (let k = 0; k < n && y > TOP; k++, y--) { const i = y * BW + x; if (IN[i]) { T[i] = t; C[i] = ri(0, 15); } } } }
function drop(t, every, a = 12, b = BW - 12) { for (let x = a; x < b; x += every * (.6 + rnd() * .8)) { const X = x | 0; let y = TOP + 2; while (y < FLOOR && T[at(X, y)] === AIR) y++; while (y < FLOOR && T[at(X, y)] === WATER) y++; if (isGround(T[at(X, y)]) && !isSolid(T[at(X, y - 1)])) T[at(X, y - 1)] = t; } }
function rock(x, r) { let y = TOP + 2; while (y < FLOOR && !solid(x, y)) y++; for (let v = -r; v <= r; v++) for (let u = -r * 1.5 | 0; u <= r * 1.5; u++) if (u * u / 2.2 + v * v < r * r && y + v < FLOOR && IN[at(x + u, y + v)]) { T[at(x + u, y + v)] = STONE; C[at(x + u, y + v)] = ri(0, 15); } }
const SETS = {
  start: ['', () => { const c = rnd() * 6; ground(x => [[SOIL, 15 + wave(x, 19, 3, c) + wave(x, 47, 4, c)]]); drop(SEED, 26); }],
  mori: ['森', () => { const c = rnd() * 6, p = ri(90, 170); ground(x => { const d = Math.abs(x - p), h = 27 + wave(x, 21, 3, c) + wave(x, 50, 5, c); return d < 24 ? [[SOIL, 12 + d * d * .02], [WATER, 12 - d * d * .02]] : [[SOIL, h]]; }); rock(p - 34, 7); rock(p + 40, 9); drop(TSEED, 21); drop(SEED, 4); drop(SPORE, 14); }],
  umi: ['海', () => { const c = rnd() * 6; ground(x => { const h = 11 + wave(x, 23, 4, c) + Math.max(0, Math.min(88, 128 - Math.abs(x - 222) * 1.5)); return [[SAND, h], [WATER, Math.max(0, 92 - h)]]; }); rock(60, 9); rock(120, 12); rock(150, 6); drop(SEED, 5); drop(TSEED, 13, 200, 246); }],
  sabaku: ['砂漠', () => { const c = rnd() * 6; ground(x => { const d = Math.abs(x - 70), h = 26 + wave(x, 30, 8, c); return d < 20 ? [[STONE, 8 + d * d * .01], [WATER, 10]] : [[SAND, h]]; }); rock(150, 14); rock(205, 8); drop(SEED, 7); drop(TSEED, 15, 40, 105); }],
  yuki: ['雪山', () => { const c = rnd() * 6; ground(x => { const m = Math.max(0, 88 - Math.abs(x - 150) * 1.35 + wave(x, 4, 2, c)); return [[STONE, 8 + m], [SNOW, 11 + wave(x, 17, 3, c)]]; }); drop(TSEED, 17); }],
  kazan: ['火山', () => { const c = rnd() * 6; ground(x => { const d = Math.abs(x - 132), m = 100 - d * 1.5; return d < 9 ? [[STONE, 12], [LAVA, 62]] : m > 15 ? [[STONE, m + wave(x, 3, 1.5, c)]] : [[SOIL, 21 + wave(x, 15, 3, c)]]; }); drop(TSEED, 16); drop(SEED, 5); }],
  machi: ['町', () => { ground(x => { const d = Math.abs(x - 214); return d < 20 ? [[SOIL, 10], [WATER, 9]] : [[SOIL, 17], [ROAD, x > 24 && x < 190 ? 3 : 0]]; }); for (let x = 20; x < 192; x++) { const i = at(x, FLOOR - 20 + 3); if (T[i] === ROAD) { C[i] = C[i - BW] = C[i + BW] = ri(0, 2); if (x % 9 < 4) C[i] = 3; } } [42, 68, 96, 124, 150, 174].forEach((x, i) => house(x, 30, i % 2)); drop(SEED, 5, 190, 250); drop(TSEED, 12, 236, 250); }],
};
