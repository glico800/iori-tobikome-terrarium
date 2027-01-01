{
// ===== ここを かえると あそびかたが かわる =====
const FAST = 2;             // 砂や 水の 動く 速さ（大きいほど 速い）
const BRUSH = 5;            // さいしょの 太さ（マウスの ホイールで かわる）
const MAX = 45;             // 生き物は いくつまで 入れるか
const WALK = .95, JUMP = 2.35, FALL = .11;   // 探検する 人の 歩く速さ、ジャンプの 強さ、落ちる 強さ
const ZOOM = 2.3;           // 中に 入ったとき、どれくらい 大きく 見えるか
const HIDE = 4;             // お宝を いちどに いくつ 埋めるか

const $ = id => document.getElementById(id), stage = $('stage'), cv = $('cv'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ================= 記録（この ブラウザの 中だけ） =================
const KEY = 'iori-tobikome-terrarium'; let save = { seen: {}, found: {}, bin: null, pets: [], orn: [], night: false };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.seen) save = { ...save, ...s }; } catch (e) {}
const keep = () => { if (scene === 'title') return; try { save.bin = pack(); save.pets = pets.map(a => [a.k, a.x | 0, a.y | 0]); save.orn = orn.map(o => [o.k, o.x | 0, o.y | 0]); localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

// ================= 音 =================
let ac, out, noise, mute = false;
function audioOn() { try { if (ac) { if (ac.state !== 'running') ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} out = ac.createGain(); out.gain.value = .6; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
function tone(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
function hiss(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .4, len); }
const last = {}, SND = {     // 名前: [つぎに 鳴らすまでの 時間, 鳴らしかた]
  pour: [.07, () => hiss('bandpass', 2600, 1800, .1, .3)], water: [.07, () => { hiss('lowpass', 900, 500, .12, .4); tone('sine', 500 + Math.random() * 500, 900, .06, .08); }], rock: [.1, () => tone('triangle', 190, 110, .08, .4)], lava: [.12, () => hiss('lowpass', 260, 120, .2, .9)], seed: [.1, () => tone('sine', 900 + Math.random() * 500, 1500, .05, .14)], erase: [.08, () => hiss('highpass', 3000, 5000, .07, .18)],
  steam: [.1, () => hiss('highpass', 2500, 6000, .25, .2)], jump: [0, () => tone('square', 320, 660, .12, .14)], dig: [.1, () => hiss('lowpass', 1500, 500, .1, .7)], chop: [0, () => { tone('triangle', 420, 140, .09, .7); hiss('bandpass', 1800, 700, .05, .5); }], swing: [0, () => hiss('bandpass', 700, 2400, .16, .5)],
  ride: [0, () => { tone('sine', 420, 880, .1, .3); tone('sine', 660, 1320, .14, .3, .08); }], no: [0, () => { tone('triangle', 300, 260, .1, .35); tone('triangle', 240, 200, .14, .35, .11); }], hot: [.3, () => { tone('square', 500, 1300, .2, .16); hiss('highpass', 2500, 6000, .3, .3); }], set: [0, () => tone('triangle', 260, 130, .1, .5)],
  in: [0, () => { tone('sine', 1300, 260, .5, .35); }], out: [0, () => tone('sine', 260, 1300, .4, .35)], light: [0, () => { tone('sine', 1500, 2600, .15, .2); }], get: [0, () => [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .22, .35, i * .07))], fan: [0, () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone('triangle', f, f, .4, .35, i * .1); tone('sine', f * 1.5, f * 1.5, .3, .12, i * .1); })],
};
const snd = n => { const s = SND[n], t = performance.now() / 1000; if (t - (last[n] || 0) < s[0]) return; last[n] = t; s[1](); };
const voice = k => { const [t, a, b, len, n] = IKIMONO[k].v; for (let i = 0; i < n; i++) tone(t, a, b, len, t === 'sine' || t === 'triangle' ? .4 : .13, i * len * 1.15); };

// ================= いまの ようす =================
let scene = 'title', time = 0, tick = 0, num = {}, tool = 0, size = BRUSH, undo = [], dayNow = 0;
let pets = [], orn = [], hid = [], bits = [], words = [], kago = [];      // 生き物、かざった お宝、埋まっている お宝、つぶ、セリフ、虫とりあみで つかまえた もの
const me = { x: BW / 2, y: 10, vx: 0, vy: 0, dir: 1, w: 2, h: 7, on: null, tool: 0, use: 0, walk: 0, ground: false, climb: false, soft: 0 };
const key = {}, mouse = { x: 0, y: 0, down: 0, over: false, lx: 0, ly: 0 };

// 流しこむ もの。[名前, 中身, キー, 音]
const TOOLS = [['土', SOIL, '1', 'pour'], ['砂', SAND, '2', 'pour'], ['石', STONE, '3', 'rock'], ['水', WATER, '4', 'water'], ['草と花', SEED, '5', 'seed'], ['木', TSEED, '6', 'seed'], ['苔', SPORE, '7', 'seed'], ['雪', SNOW, '8', 'pour'], ['溶岩', LAVA, '9', 'lava'], ['道路', ROAD, '0', 'rock'], ['家', HOUSE, '-', 'set'], ['消す', AIR, 'Del', 'erase']];
const CODE = { Minus: 10, NumpadSubtract: 10, Delete: 11, Backspace: 11 }; for (let i = 0; i < 10; i++) CODE['Digit' + (i + 1) % 10] = CODE['Numpad' + (i + 1) % 10] = i;
// 中で 使う 道具
const GEAR = ['スコップ', 'おの', '虫とりあみ', 'ライト'], GEARV = ['掘る', '切る', 'つかまえる', 'お宝を照らす'];

// ================= 体の 動き =================
// x = まん中、y = 足の 下の ます。w = 体の 半分の はば、h = 高さ
const room = (o, x, y) => { for (let v = 1; v <= o.h; v += v + 2 > o.h && v < o.h ? 1 : 2) for (let u = -o.w; u <= o.w; u += o.w || 1) if (solid(x + u, y - v)) return false; return true; };
const stand = o => { for (let u = -o.w; u <= o.w; u += o.w || 1) if (solid(o.x + u, o.y)) return true; return false; };
function goX(o, dx, up = 4) { while (Math.abs(dx) > .001) { const d = Math.max(-1, Math.min(1, dx)); dx -= d; let ok = false; for (let k = 0; k <= up; k++) if (room(o, o.x + d, o.y - k)) { o.x += d; o.y -= k; ok = true; break; } if (!ok) return false; } return true; }
function goY(o, dy) { while (Math.abs(dy) > .001) { const d = Math.max(-1, Math.min(1, dy)); dy -= d; if (!room(o, o.x, o.y + d) || o.y + d < 9) { if (d > 0) o.y = Math.floor(o.y + d); return false; } o.y += d; } return true; }
const pop = o => { if (!room(o, o.x, o.y)) { for (let k = 0; k < 3 && o.y > 14 && !room(o, o.x, o.y); k++) o.y--; o.x += Math.sign(BW / 2 - o.x) * .3; o.vy = 0; return true; } return false; };   // 埋まったら 上に 出てくる
const burn = o => { for (let v = -1; v < 4; v++) for (const u of [-o.w, 0, o.w]) { const X = o.x + u | 0, Y = o.y - v | 0; if (X > 0 && Y > 0 && X < BW && Y < BH && T[at(X, Y)] === LAVA) return true; } return false; };
function ouch(o) { o.vy = -2.7; o.hot = 40; snd('hot'); say(o, 'アチチ！'); }
const say = (o, text) => { words = words.filter(w => w.o !== o); words.push({ o, text, t: 70 }); };
const puff = (x, y, n, c, s = 1) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (rnd() - .5) * 2 * s, vy: (rnd() - .8) * 1.6 * s, t: ri(18, 42), c: Array.isArray(c) ? c[i % c.length] : c }); };

// ---- 生き物 1ぴき。inp は 乗っている ときの キー ----
function pet(k, x, y) { const K = IKIMONO[k]; return { k, K, x, y, vx: 0, vy: 0, dir: rnd() < .5 ? 1 : -1, w: Math.min(5, K.w / 2 - 2 | 0), h: Math.min(8, K.h - 2), th: 0, go: 1, t: rnd() * 99, born: 14, tx: x, ty: y }; }
function live(a, inp) {
  const K = a.K, sp = K.sp; a.t++; if (a.born) a.born--; if (a.hot) { a.hot--; if (a.hot % 4 === 0) bits.push({ x: a.x, y: a.y - 2, vx: 0, vy: -.6, t: 20, c: '#e8f4f8' }); }
  if (K.mv !== 'ghost' && pop(a)) return; if (burn(a) && K.mv !== 'ghost') ouch(a);
  const water = wet(a.x, a.y - 2), B = inp ? 1.7 : 1;
  if (--a.th < 0) { a.th = ri(50, 200); if (!inp) { a.go = K.car || rnd() < .75 ? 1 : 0; if (!K.car && rnd() < .4) a.dir = -a.dir; a.tx = ri(16, BW - 16); a.ty = ri(22, BH - 14); } }
  if (K.mv === 'fly' || K.mv === 'ghost') {
    let dx, dy; if (inp) { dx = inp.x; dy = inp.y; } else { const d = Math.hypot(a.tx - a.x, a.ty - a.y) || 1; if (d < 4) a.th = 0; dx = (a.tx - a.x) / d; dy = (a.ty - a.y) / d + Math.sin(a.t * .12) * .5; }
    a.vx += (dx * sp * B - a.vx) * .12; a.vy += (dy * sp * B - a.vy) * .12; if (Math.abs(a.vx) > .08) a.dir = Math.sign(a.vx);
    if (K.mv === 'ghost') { a.x = Math.max(10, Math.min(BW - 10, a.x + a.vx)); a.y = Math.max(20, Math.min(BH - 6, a.y + a.vy)); } else if (!goX(a, a.vx, 0) | !goY(a, a.vy)) a.th = Math.min(a.th, 6);
    a.step = a.t / 7 | 0; return;
  }
  if (K.mv === 'swim' && water) {
    let dx, dy; if (inp) { dx = inp.x; dy = inp.y; } else { dx = a.dir; dy = Math.sin(a.t * .03 + a.tx) * .45; if (!wet(a.x + a.dir * (a.w + 3), a.y - 2)) { a.dir = -a.dir; a.vx = 0; } if (!wet(a.x, a.y - a.h - 2)) dy = .5; else if (!wet(a.x, a.y + 2)) dy = -.5; }
    a.vx += (dx * sp * B - a.vx) * .1; a.vy += (dy * sp * B * 1.2 - a.vy) * .1; if (inp && inp.x) a.dir = inp.x; goX(a, a.vx, 2); if (!goY(a, a.vy)) a.vy = 0; a.step = a.t / 8 | 0; if (a.t % 50 < 1) bits.push({ x: a.x + a.dir * 5, y: a.y - 4, vx: 0, vy: -.4, t: 30, c: '#d8f3ff', f: 1 });
    if (inp && inp.y < 0 && !wet(a.x, a.y - 5)) a.vy = -2.3; return;                       // 水から とびだす
  }
  const on = stand(a); a.vy = Math.min(2.6, a.vy + FALL);
  if (K.mv === 'swim') { if (on) { a.vy = -1.1; a.vx = inp ? inp.x * .7 : a.dir * .5; if (rnd() < .2) a.dir = -a.dir; } goX(a, a.vx); if (!goY(a, a.vy)) a.vy = 0; a.step = a.t / 5 | 0; return; }   // 水がないと ピチピチ はねる
  if (water) a.vy = wet(a.x, a.y - a.h) ? -.5 : Math.min(a.vy, .15) - .12;
  const dx = inp ? inp.x : a.go ? a.dir : 0; if (inp && inp.x) a.dir = inp.x; let moved = true;
  if (K.mv === 'hop' && !inp) { if (on && a.go && a.t % 34 < 1) { a.vy = -K.jp * .75; } if (!on || water) moved = goX(a, a.dir * sp); }
  else if (dx) { if (inp && inp.dig && K.climb) scoop(a.x + dx * (a.w + 2), a.y - 3, 5, .6); moved = goX(a, dx * sp * B, 4); }
  if (inp && inp.dig && K.climb && !dx) scoop(a.x, a.y + 2, 6, .6);
  if (!moved) { if (K.climb && (inp ? true : a.go && rnd() > .012)) a.vy = -.7; else if (!inp) { a.dir = -a.dir; } }      // わらじ虫と カブトムシは かべを のぼる
  if (inp && inp.y < 0 && (on || water)) { a.vy = -(K.jp || 2.3); snd('jump'); }
  if (!goY(a, a.vy)) a.vy = Math.min(0, a.vy) * 0; if (dx || !on) a.step = a.t / (K.car ? 99 : 7) | 0;
  if (!inp && !K.car && T[at(Math.max(1, Math.min(BW - 2, a.x + a.dir * (a.w + 3))), a.y - 1)] === LAVA) a.dir = -a.dir;
}

// ---- スコップで 掘る ----
function scoop(x, y, r, p = .5) { let n = 0; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const X = x + u | 0, Y = y + v | 0; if (u * u + v * v > r * r || X < 1 || Y < 1 || X >= BW || Y >= BH) continue; const i = at(X, Y), t = T[i]; if ((t === SOIL || t === SAND || t === SNOW || t === MOSS || (t === STONE && rnd() < .35)) && rnd() < p) { if (rnd() < .12) bits.push({ x: X, y: Y, vx: (rnd() - .5) * 1.6, vy: -rnd() * 1.8, t: 28, c: COLOR[t][C[i]] }); T[i] = AIR; n++; } } if (n) snd('dig'); return n; }

// ---- 探検する 人 ----
function useGear() {                         // ↓ か マウスで、もっている 道具を 使う
  const fx = me.x + me.dir * 5, hold = me.use > 0;
  if (me.tool === 0) { if (tick % 6 === 0) { me.swing = 8; const sx = key.ArrowLeft ? -1 : key.ArrowRight ? 1 : 0; if (sx) scoop(me.x + sx * 4, me.y - 4, 6, .8); else scoop(me.x, me.y + 1, 4, .8); } }
  else if (me.tool === 1) { if (tick % 16 === 0 || !hold) { me.swing = 10; let n = 0; for (let v = 1; v < 9; v++) for (let u = -3; u < 9; u++) { const X = me.x + me.dir * u | 0, Y = me.y - v | 0; if (X > 0 && X < BW && Y > 0 && isPlant(T[at(X, Y)])) { T[at(X, Y)] = AIR; n++; } } if (n) { snd('chop'); puff(fx, me.y - 4, 6, ['#b9793f', '#56b954']); setTimeout(droop, 120); } else if (!hold) snd('swing'); } }
  else if (me.tool === 2) { if (!hold) { me.swing = 14; snd('swing'); const a = near1(16, true); if (a) { pets.splice(pets.indexOf(a), 1); kago.push(a.k); puff(a.x, a.y - 4, 10, '#fff'); voice(a.k); card(a.K.pic, `${a.K.n}をつかまえた！<br><small>もう1回ふると逃がせる</small>`, 1500); } else if (kago.length) { const a = pet(kago.pop(), fx, me.y - 3); pets.push(a); puff(a.x, a.y, 8, '#fff'); voice(a.k); say(a, 'わーい！'); } } }
  else if (!hold) { snd('light'); me.flash = 150; if (!hid.length) say(me, 'もう埋まってない'); }
  me.use++;
}
const near1 = (r, air) => pets.filter(a => a !== me.on).map(a => [Math.hypot(a.x - me.x - (air ? me.dir * 5 : 0), (a.y - a.h / 2) - (me.y - 4)) - a.K.w / 2 - (a.k === 'W' ? 3 : 0), a]).filter(q => q[0] < r).sort((a, b) => a[0] - b[0])[0]?.[1];
function ride() { if (me.on) { me.x = me.on.x; me.y = me.on.y - me.on.h; me.on = null; me.vy = -1.9; me.soft = 0; snd('jump'); return; } const a = near1(5); if (a) { me.on = a; a.go = 1; snd('ride'); voice(a.k); say(a, a.k === 'W' ? 'わらじ〜！' : 'いいよ！'); } else if (me.ground || me.climb) { me.vy = -JUMP; me.climb = false; snd('jump'); } }
function walk() {
  const ix = (key.ArrowRight ? 1 : 0) - (key.ArrowLeft ? 1 : 0), up = key.ArrowUp, dn = key.ArrowDown || (mouse.down && mouse.over);
  if (me.swing) me.swing--; if (me.flash) me.flash--; if (me.hot) me.hot--;
  const a = me.on;
  if (a) { live(a, { x: ix, y: (up ? -1 : 0) + (key.ArrowDown ? 1 : 0), dig: dn }); me.x = a.x; me.y = a.y - a.K.h + 4; me.dir = a.dir; me.use = 0; }
  else {
    if (pop(me)) { } else if (burn(me)) ouch(me);
    const water = wet(me.x, me.y - 4), X = Math.max(1, Math.min(BW - 2, me.x)) | 0, tr = T[at(X, me.y - 4)], tree = tr === WOOD || tr === LEAF || T[at(X, me.y - 1)] === WOOD; me.ground = stand(me); if (ix) me.dir = ix;
    const moved = ix ? goX(me, ix * (water ? .7 : WALK), 4) : true; if (ix) me.walk++;
    if (tree && up) me.climb = true; if (!tree || me.ground && !up) me.climb = false;
    if (me.climb) { me.vy = up ? -.8 : key.ArrowDown ? .8 : 0; me.soft = 0; }
    else if (water) { me.vy += ((up ? -.9 : key.ArrowDown ? .9 : -.12) - me.vy) * .15; if (up && !wet(me.x, me.y - 8)) me.vy = -1.7; if (tick % 40 === 0) bits.push({ x: me.x, y: me.y - 7, vx: 0, vy: -.4, t: 30, c: '#d8f3ff' }); me.soft = 0; }
    else if (!moved && up) { me.vy = -.8; me.walk++; }                         // かべに むかって ↑で よじのぼる
    else { if (up && me.ground && !me.held) { me.vy = -JUMP; snd('jump'); } me.vy = Math.min(me.soft ? .6 : 2.6, me.vy + FALL); }
    me.held = up; if (!goY(me, me.vy)) { if (me.vy > 0) me.soft = 0; me.vy = 0; }
    if (dn && !me.climb && !(water && !me.ground && key.ArrowDown)) useGear(); else me.use = 0;
  }
  for (const h of hid) if (Math.abs(h.x - me.x) < 7 && Math.abs(h.y - me.y + 3) < 9) { h.got = true; const first = !save.found[h.k]; save.found[h.k] = 1; snd(first ? 'get' : 'set'); puff(h.x, h.y, 16, ['#ffe14d', '#fff', '#ff9ec0']); card(TAKARA[h.k].pic, `お宝！ ${TAKARA[h.k][0]}`, 2200); takara(); keep(); }
  if (hid.some(h => h.got)) { hid = hid.filter(h => !h.got); if (!hid.length) bury(); }
}
function bury() {                            // お宝を 地面の 中に かくす。まだ もっていない ものから
  const left = TAKARA.map((_, i) => i).filter(i => !save.found[i]).sort(() => rnd() - .5); if (!save.found[0] && left.length) { left.splice(left.indexOf(0), 1); left.splice(ri(0, 2), 0, 0); }
  for (const k of left.slice(0, HIDE)) { let best = null; for (let n = 0; n < 200 && !best; n++) { const x = ri(20, BW - 20), y = ri(30, BH - 7); if (isGround(T[at(x, y)]) && isGround(T[at(x, y - 4)]) && !hid.some(h => Math.abs(h.x - x) < 24)) best = [x, y]; } const [x, y] = best || [ri(30, BW - 30), 30]; hid.push({ k, x, y }); }
}

// ================= 生き物を 呼ぶ =================
const has = n => n === 'night' ? (save.night ? 1 : 0) : n === 'kinds' ? Object.keys(save.seen).length : num[n] || 0;
const rate = k => { const e = Object.entries(IKIMONO[k].need); return e.reduce((s, [n, v]) => s + Math.min(1, has(n) / v), 0) / (e.length || 1) + (e.length ? 0 : 1); };   // わらじ虫は なにもなくても いつでも 来る
const ok = k => rate(k) >= .999;
function spot(K) {                           // その 生き物が いられる 場所を さがす
  const a = { w: Math.min(5, K.w / 2 - 2 | 0), h: Math.min(8, K.h - 2) }, inS = scene === 'in', px = inS ? me.x + me.dir * 22 : mouse.over ? mouse.x : -1, py = inS ? me.y - 8 : mouse.y;
  for (let n = 0; n < 400; n++) { const x = n ? ri(16, BW - 16) : px, y = n ? ri(20, BH - 8) : py; if (x < 8 || x > BW - 8 || y < 14 || y > BH - 5 || !room(a, x, y)) continue;
    if (K.mv === 'swim') { if (wet(x, y - 2) && wet(x - a.w, y - 2) && wet(x + a.w, y - 2)) return [x, y]; continue; } if (wet(x, y - 2)) continue; if (K.mv === 'fly' || K.mv === 'ghost' || !n) return [x, y];
    let q = y; while (q < BH - 3 && !solid(x, q)) q++; if (wet(x, q - 1) || T[at(x, q - 1)] === LAVA || !room(a, x, q)) continue; return [x, q]; }
  return null;
}
const turn = {};
function call(c) {
  const L = KEYS[c]; if (!L) return; const can = L.filter(ok), fresh = can.find(k => !save.seen[k]);
  if (!can.length) { const k = L.find(k => !save.seen[k]) || L[0]; snd('no'); return wants(k); }
  turn[c] = (turn[c] || 0) + 1; const k = fresh || can[turn[c] % can.length], K = IKIMONO[k], p = spot(K); if (!p) { snd('no'); return card(K.pic, `${K.n}が入る場所がない！`, 1300); }
  const a = pet(k, ...p); pets.push(a); if (pets.length > MAX) { const i = pets.findIndex(q => q !== me.on); puff(pets[i].x, pets[i].y, 6, '#fff'); pets.splice(i, 1); } puff(a.x, a.y - 3, 12, ['#fff', '#ffe14d']); voice(k);
  if (!save.seen[k]) { save.seen[k] = 1; const before = letters(); setTimeout(() => snd('get'), 260); card(K.pic, `${K.n} が来た！`, 1500); if (before === 26 && !save.all) { save.all = 1; setTimeout(() => { snd('fan'); card(IKIMONO.W.pic, 'AからZまで全部そろった！', 5000); for (let i = 0; i < 8; i++) setTimeout(() => puff(ri(40, BW - 40), ri(25, 70), 40, ['#ffe14d', '#ff5d7d', '#5aa6ff', '#6fcb4c', '#fff'], 2), i * 260); }, 1500); } look(); }
}
const letters = () => Object.values(KEYS).filter(L => L.some(k => save.seen[k])).length;

// ================= ボタンと お知らせ =================
let cardT = 0; function card(pic, html, ms) { $('card').innerHTML = `<img src="${pic}" alt=""><div>${html}</div>`; $('card').classList.add('show'); clearTimeout(cardT); cardT = setTimeout(() => $('card').classList.remove('show'), ms); }
const wants = k => card(IKIMONO[k].pic, `${IKIMONO[k].n}「これがほしい！」<div class="need">${Object.entries(IKIMONO[k].need).map(([n, v]) => { const p = Math.min(1, has(n) / v); return `<span>${NEEDS[n]}</span><i class="${p >= 1 ? 'full' : ''}" style="--p:${Math.round(p * 100)}%"></i>`; }).join('')}</div>`, 2600);
const keyEl = {};
function build() {
  $('tools').innerHTML = TOOLS.map((t, i) => `<button type="button" class="key" data-i="${i}"><b>${t[2]}</b><i></i>${t[0]}</button>`).join('');
  [...$('tools').children].forEach((b, i) => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 10; c.height = 7; const t = TOOLS[i][1], m = { [SEED]: [GRASS, FLOWER], [TSEED]: [LEAF], [SPORE]: [MOSS] }[t] || [t]; for (let y = 0; y < 7; y++) for (let x = 0; x < 10; x++) { q.fillStyle = t === AIR ? (x + y & 1 ? '#fff' : '#c3cfd0') : COLOR[m[rnd() * m.length | 0]][t === TSEED ? ri(0, 3) : t === HOUSE ? [4, 4, 0, 0, 6, 0, 0][y] : t === ROAD ? (y === 3 && x % 5 < 3 ? 3 : 0) : ri(0, 11)]; q.fillRect(x, y, 1, 1); } b.querySelector('i').style.background = `url(${c.toDataURL()}) 0/100% 100%`; b.onclick = () => pick(i); });
  $('keys').innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map(r => `<div>${[...r].map(c => `<button type="button" class="key" data-c="${c}" aria-label="${c}"><b>${c}</b><img alt=""></button>`).join('')}</div>`).join('');
  for (const b of $('keys').querySelectorAll('button')) { keyEl[b.dataset.c] = b; b.onclick = () => call(b.dataset.c); }
  const p = $('pad'); GEAR.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gear'; b.innerHTML = `<b>${i + 1}</b><span>${n}</span>`; b.onclick = () => gear(i); p.prepend(b); p.insertBefore(b, p.children[i + 1] || null); });
  // 中に いるときの キーの 絵は、押している あいだ きく
  for (const b of p.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.onpointerdown = e => { e.preventDefault(); audioOn(); press(k); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { key[k] = false; }; }
  // バイオームセット
  $('sets').innerHTML = Object.entries(SETS).slice(1).map(([k, s]) => `<button type="button" class="chip" data-s="${k}">${s[0]}</button>`).join('');
  for (const b of $('sets').children) b.onclick = () => { mark(); biome(b.dataset.s); $('sets').hidden = true; snd('ride'); };
  for (const b of stage.querySelectorAll('button')) b.addEventListener('click', e => { audioOn(); if (e.detail) b.blur(); });
}
function takara() { $('takara').innerHTML = TAKARA.map((t, i) => `<button type="button" data-i="${i}" ${save.found[i] ? '' : 'disabled'} class="${tool === 100 + i ? 'on' : ''}" aria-label="${save.found[i] ? t[0] : 'まだ見つけていないお宝'}"><img src="${t.pic}" alt=""></button>`).join(''); for (const b of $('takara').children) b.onclick = () => { audioOn(); pick(100 + +b.dataset.i); b.blur(); }; }
function pick(i) { tool = i; [...$('tools').children].forEach((b, j) => b.classList.toggle('on', j === i)); takara(); snd('seed'); }
function gear(i) { me.tool = i; document.querySelectorAll('.gear').forEach((b, j) => b.classList.toggle('down', j === i)); document.querySelector('[data-k=ArrowDown] span').textContent = GEARV[i]; }
let goalK = null;
function look() {                            // キーボードの 光と、つぎの 目標
  for (const c in KEYS) { const L = KEYS[c], b = keyEl[c], next = L.find(k => !save.seen[k] && ok(k)) || L.find(k => !save.seen[k]), got = L.filter(k => save.seen[k]), show = next && (ok(next) || !got.length) ? next : got[got.length - 1]; b.classList.toggle('got', !!save.seen[show]); b.classList.toggle('ok', !save.seen[show] && ok(show)); const im = b.querySelector('img'); if (im.dataset.k !== show) { im.src = IKIMONO[show].pic; im.dataset.k = show; } }
  const rest = Object.keys(IKIMONO).filter(k => !save.seen[k]); goalK = rest.sort((a, b) => (b === 'W') - (a === 'W') || rate(b) - rate(a))[0];
  $('goal').innerHTML = goalK ? ok(goalK) ? `<b>${goalK[0]}</b>を押すと<img src="${IKIMONO[goalK].pic}" alt="">${IKIMONO[goalK].n}` : `<b>${goalK[0]}</b><img src="${IKIMONO[goalK].pic}" alt="">${Object.entries(IKIMONO[goalK].need).filter(([n, v]) => has(n) < v).map(([n]) => NEEDS[n]).join('と')}がほしい` : `全${Object.keys(IKIMONO).length}種類そろった！`;
}
const nightText = () => { $('night').textContent = save.night ? '昼にする' : '夜にする'; };
function show(s) { scene = s; stage.dataset.scene = s; fit(); }

// 戻す（Ctrl+Z でも）
function mark() { undo.push([T.slice(), C.slice(), pets.slice(), orn.slice()]); if (undo.length > 20) undo.shift(); }
function back() { const u = undo.pop(); if (!u) return snd('no'); [T, C, pets, orn] = u; plants = []; snd('set'); }
function biome(n) { clearBin(); hid = []; SETS[n][1](); pets = pets.filter(a => a.k === 'W').slice(0, 1); orn = []; if (!pets.length) { const p = spot({ w: 20, h: 8, mv: 'walk' }) || [BW / 2, 20]; pets = [pet('W', ...p)]; } else pets[0].y = 16; num = census(); look(); }

// ================= 流しこむ =================
function pour(x, y) {
  const t = TOOLS[tool], erase = mouse.down === 2 || tool === 11, r = size;
  if (!erase && tool >= 100) { if (mouse.fresh) { orn.push({ k: tool - 100, x, y }); snd('set'); } return; }
  if (erase) { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r) { const X = x + u | 0, Y = y + v | 0; if (X > 0 && Y > 0 && X < BW && Y < BH && T[at(X, Y)] !== WALL) T[at(X, Y)] = AIR; } const far = o => Math.hypot(o.x - x, o.y - 3 - y) > r + 3; pets = pets.filter(a => far(a) || (puff(a.x, a.y, 8, '#fff'), false)); orn = orn.filter(far); return snd('erase'); }
  if (t[1] === HOUSE) { if (mouse.fresh) { house(x, y); snd('set'); } return; }
  snd(t[3]); if (t[1] === SEED || t[1] === TSEED || t[1] === SPORE) { if (mouse.fresh || tick % (t[1] === TSEED ? 14 : 3) === 0) put(x + (mouse.fresh ? 0 : ri(-r, r)), y, t[1], ri(0, 15)); return; }
  const fixed = t[1] === STONE || t[1] === ROAD, R = t[1] === ROAD ? 1 : r;
  for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (t[1] === ROAD || (u * u + v * v <= R * R + 1 && (fixed || rnd() < .4))) put(x + u, y + v, t[1], t[1] === ROAD ? (v === 0 && (x + u | 0) % 9 < 4 ? 3 : ri(0, 2)) : ri(0, 15));
}
function stroke() { const d = Math.hypot(mouse.x - mouse.lx, mouse.y - mouse.ly), n = Math.max(1, Math.ceil(d / Math.max(1, size * .6))), one = tool < 12 && [SEED, TSEED, SPORE, HOUSE].includes(TOOLS[tool][1]) || tool >= 100; if (one && mouse.down !== 2) pour(mouse.x, mouse.y); else for (let i = 1; i <= Math.min(n, 60); i++) pour(mouse.lx + (mouse.x - mouse.lx) * i / n, mouse.ly + (mouse.y - mouse.ly) * i / n); mouse.lx = mouse.x; mouse.ly = mouse.y; mouse.fresh = false; }

// ================= マウスと キーボード =================
const cam = { x: BW / 2, y: BH / 2, s: 4, ox: 0, oy: 0 }, view = { s: 4, ox: 0, oy: 0 }; let W = 1, H = 1, dpr = 1, inZoom = ZOOM;
const toBin = e => { mouse.x = (e.clientX - cam.ox) / cam.s + cam.x; mouse.y = (e.clientY - cam.oy) / cam.s + cam.y; mouse.over = mouse.x > 3 && mouse.y > 0 && mouse.x < BW - 3 && mouse.y < BH - 2; };
cv.addEventListener('pointerdown', e => { toBin(e); if (scene === 'title') return; audioOn(); $('sets').hidden = true; if (!mouse.over) return; cv.setPointerCapture(e.pointerId); mouse.down = e.button === 2 ? 2 : 1; mouse.fresh = true; mouse.lx = mouse.x; mouse.ly = mouse.y; if (scene === 'play') { mark(); stroke(); } });   // すぐ はなしても 1回は 出る
cv.addEventListener('pointermove', toBin); cv.addEventListener('pointerleave', () => { mouse.over = false; }); const up = () => { mouse.down = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY < 0 ? 1 : -1; if (scene === 'in') inZoom = Math.max(1.2, Math.min(4, inZoom + d * .2)); else size = Math.max(1, Math.min(14, size + d)); }, { passive: false });
function enter() { if (scene !== 'play') return; mark(); undo.at(-1)[2] = pets.slice(); Object.assign(me, { x: BW / 2, y: 12, vx: 0, vy: 0, on: null, climb: false, soft: 1, use: 0 }); mouse.down = 0; num = census(); if (!hid.length) bury(); $('sets').hidden = true; show('in'); snd('in'); inZoom = ZOOM; }
function leave() { me.on = null; for (const k of kago) { const a = pet(k, me.x, me.y); pets.push(a); } kago = []; for (const k in key) key[k] = false; show('play'); snd('out'); keep(); }
function press(k) { const was = key[k]; key[k] = true; if (was) return; if (k === 'Enter') { key[k] = false; scene === 'play' ? enter() : scene === 'in' && leave(); } else if (k === 'Space' && scene === 'in') ride(); }
addEventListener('keydown', e => {          // e.code なので、日本語入力の ままでも うごく
  const c = e.code; if (e.altKey || e.metaKey) return; if (e.ctrlKey) { if (c === 'KeyZ' && scene === 'play') { e.preventDefault(); back(); } return; }
  const tab = document.activeElement?.tagName === 'BUTTON' && (c === 'Enter' || c === 'Space'); if (tab) return;
  if (scene === 'title') { if (c === 'Enter' || c === 'Space') { e.preventDefault(); begin(); } return; }
  if (/^Arrow|^Space|^Enter|^NumpadEnter|^Backspace|^Digit|^Numpad|^Key|^Minus|^Delete/.test(c)) e.preventDefault(); audioOn();
  if (/^Arrow/.test(c) && scene === 'play') { if (!e.repeat) enter(); key[c] = true; return; }                  // 矢印キーでも 中に 入る
  if (c === 'Escape') { if (scene === 'in') leave(); return; } if (c === 'NumpadEnter') return press('Enter'); if (/^Arrow|^Space|^Enter/.test(c)) return e.repeat ? 0 : press(c);
  if (e.repeat) return; if (/^Key/.test(c)) { const k = c[3]; keyEl[k].classList.add('down'); return call(k); }
  if (c in CODE) { if (scene === 'in') { if (CODE[c] < 4) { gear(CODE[c]); snd('seed'); } } else pick(CODE[c]); }
});
addEventListener('keyup', e => { const c = e.code; key[c] = false; if (/^Key/.test(c)) keyEl[c[3]]?.classList.remove('down'); });
addEventListener('blur', () => { for (const k in key) key[k] = false; mouse.down = 0; });

function begin() {
  audioOn(); document.activeElement?.blur(); pets = []; orn = []; undo = []; clearBin();
  if (save.bin) { try { unpack(save.bin); pets = save.pets.filter(p => IKIMONO[p[0]]).map(p => pet(...p)); orn = save.orn.filter(o => TAKARA[o[0]]).map(([k, x, y]) => ({ k, x, y })); } catch (e) { biome('start'); } } else { save.night = false; biome('start'); }
  num = census(); nightText(); show('play'); pick(0); gear(0); look(); snd('ride'); if (!save.seen.W) setTimeout(() => card(IKIMONO.W.pic, '左でえらんで、瓶の中に流そう！', 2600), 300);
}

// ================= 画面の 大きさ =================
function fit() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  let l = 16, r = W - 16, t = 16, b = H - 30; if (scene === 'play') { const a = $('tools').getBoundingClientRect(), k = $('keys').getBoundingClientRect(), q = $('takara').getBoundingClientRect(); b = k.top - 12; if (W > 760) { l = a.right + 14; r = q.left - 14; t = 64; } else { t = q.bottom + 8; l = 4; r = W - 4; } } else if (scene === 'title') { t = H * .3; b = H * .84; }
  view.s = Math.min((r - l) / BW, (b - t) / (BH + 4)); view.ox = (l + r) / 2; view.oy = (t + b) / 2;
}
addEventListener('resize', fit);

// ================= 絵 =================
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, cells = mk(BW, BH), cg = cells.getContext('2d'), img = cg.createImageData(BW, BH), px = new Uint32Array(img.data.buffer);
// 瓶の 中の 空（昼と 夜）
const sky = [['#8fd8f2', '#bfeaf5', '#e9f8ee'], ['#141c48', '#24306e', '#43508f']].map((cs, n) => { const c = mk(BW, BH), q = c.getContext('2d'), G = q.createLinearGradient(0, 0, 0, BH); cs.forEach((k, i) => G.addColorStop(i / 2, k)); q.fillStyle = G; q.fillRect(0, 0, BW, BH);
  const cl = (x, y, s) => { q.fillRect(x, y, 26 * s, 4); q.fillRect(x + 4 * s, y - 3, 15 * s, 3); q.fillRect(x + 8 * s, y - 6, 7 * s, 3); };
  if (n) { q.fillStyle = '#fff'; for (let i = 0; i < 70; i++) q.fillRect(rnd() * BW | 0, rnd() * 90 | 0, 1, 1); q.fillStyle = '#ffeFA8'; for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if (x * x + y * y < 66 && (x - 4) ** 2 + (y + 3) ** 2 > 48) q.fillRect(200 + x, 38 + y, 1, 1); } else { q.fillStyle = '#ffffffcc'; cl(34, 44, 1.2); cl(176, 32, 1.5); cl(120, 62, .9); }
  q.fillStyle = n ? '#1d2760' : '#a9dcd6'; for (let x = 0; x < BW; x++) { const h = 30 + Math.sin(x / 23) * 9 + Math.sin(x / 9) * 2 | 0; q.fillRect(x, BH - h, 1, h); } q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < N; i++) if (!IN[i]) q.fillRect(i % BW, i / BW | 0, 1, 1); return c; });
// ガラス
const glass = (() => { const c = mk(BW + 12, BH + 10), q = c.getContext('2d'), is = (x, y) => x >= 0 && y >= 0 && x < BW && y < BH && IN[y * BW + x];
  for (let y = -4; y < BH + 6; y++) for (let x = -6; x < BW + 6; x++) { const X = x + 6, Y = y + 4; if (is(x, y)) { const l = x < 132 && !is(x - 9, y) && is(x - 5, y) && y > 30 && y < 112, r = x > 132 && !is(x + 8, y) && is(x + 6, y) && y > 40 && y < 96; if (l || r) { q.fillStyle = '#ffffff55'; q.fillRect(X, Y, 1, 1); } continue; }
    let d = 9; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (is(x + u, y + v)) d = Math.min(d, Math.hypot(u, v)); if (d <= 4 && y > 0) { q.fillStyle = d < 1.5 ? '#f4fdffcc' : d < 3 ? '#cfeef599' : '#ffffffdd'; q.fillRect(X, Y, 1, 1); } }
  q.fillStyle = '#eefbffdd'; q.fillRect(BW / 2 - NECK, 2, NECK * 2 + 12, 4); q.fillStyle = '#9fd3de'; q.fillRect(BW / 2 - NECK, 6, NECK * 2 + 12, 1); return c; })();
function roomPic(n) {                        // 机の上と 部屋
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, d = BH - 12;
  R(n ? '#0b2c33' : '#1a6a70', -900, -900, 2100, 2100); for (let x = -896; x < 1200; x += 28) R(n ? '#0d3239' : '#1e747a', x, -900, 14, 2000);
  R(n ? '#4a2c22' : '#c07a45', -900, d, 2100, 900); R(n ? '#5d3a2b' : '#dc9a5c', -900, d, 2100, 3); for (let i = 0; i < 9; i++) R(n ? '#3f251d' : '#ab6938', -900 + i * 37 % 200, d + 14 + i * 13, 2000, 1);
  R('#0003', 14, BH + 2, BW - 20, 7);
  const B = [['#e2574c', 52, 9], ['#f2b632', 46, 8], ['#4a78c9', 56, 10], ['#f4f1e6', 42, 7]]; let y = d + 4; B.forEach(([c, w, h], i) => { y -= h; R(n ? '#0005' : '#0002', -68 + i, y + h - 1, w, 1); R(c, -68 + i * 3, y, w, h - 1); R('#fff9', -64 + i * 3, y + 2, 3, h - 5); if (n) R('#0a1a3a77', -68 + i * 3, y, w, h); });
  R('#f2f4f4', BW + 20, d - 26, 26, 30); R('#d3dada', BW + 40, d - 26, 6, 30); R('#f2f4f4', BW + 46, d - 18, 7, 3); R('#f2f4f4', BW + 50, d - 18, 3, 14); R('#f2f4f4', BW + 46, d - 6, 7, 3); R('#e2574c', BW + 25, d - 52, 4, 26); R('#ffd23e', BW + 32, d - 58, 4, 32); R('#4aa3ff', BW + 38, d - 48, 3, 22); R('#ffe6c2', BW + 25, d - 55, 4, 3); R('#ffe6c2', BW + 32, d - 61, 4, 3); if (n) R('#0a1a3a77', BW + 20, d - 61, 33, 65);
}
function sprite(c, x, y, dir, sq = 1) { x = Math.round(x); y = Math.round(y); g.save(); g.translate(x, y + 1); g.scale(dir < 0 ? -1 : 1, 1); if (sq !== 1) g.scale(2 - sq, sq); g.drawImage(c, -(c.width >> 1), -c.height); g.restore(); }
const glow = (x, y, r, c) => { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, c); G.addColorStop(1, '#0000'); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); };
function star(x, y, s, c) { g.fillStyle = c; x = Math.round(x); y = Math.round(y); g.fillRect(x - s, y, s * 2 + 1, 1); g.fillRect(x, y - s, 1, s * 2 + 1); }
function draw() {
  const n = save.night && scene !== 'title', inS = scene === 'in', P = n ? PALN : PAL;
  // カメラ。中に いるときは 人を 追いかける
  const ts = inS ? Math.max(view.s, Math.min(W / BW, H / BH)) * inZoom : view.s, hw = W / 2 / ts, hh = H / 2 / ts, tx = inS ? Math.max(Math.min(hw - 20, BW / 2), Math.min(Math.max(BW - hw + 20, BW / 2), me.x)) : BW / 2, ty = inS ? Math.max(Math.min(hh - 16, BH / 2), Math.min(Math.max(BH - hh + 24, BH / 2), me.y - 8)) : BH / 2 - 1, e = calm || !cam.ready ? 1 : .11; cam.ready = 1;
  cam.s += (ts - cam.s) * e; cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e; cam.ox += ((inS ? W / 2 : view.ox) - cam.ox) * e; cam.oy += ((inS ? H / 2 : view.oy) - cam.oy) * e;
  const k = cam.s * dpr; g.setTransform(k, 0, 0, k, (cam.ox - cam.x * cam.s) * dpr, (cam.oy - cam.y * cam.s) * dpr); g.imageSmoothingEnabled = false;
  roomPic(n); g.drawImage(sky[n ? 1 : 0], 0, 0);
  const top = n ? 0xffc08a5a : 0xffffe6b0; for (let i = 0; i < N; i++) { const t = T[i]; px[i] = t === AIR || t === WALL ? 0 : t === WATER && T[i - BW] === AIR ? top : P[t * 16 + (t === WATER ? 0 : C[i])]; } cg.putImageData(img, 0, 0); g.drawImage(cells, 0, 0);
  for (const o of orn) sprite(TAKARA[o.k].f, o.x, o.y, 1);
  for (const h of hid) if (inS) { const d = Math.hypot(h.x - me.x, h.y - me.y), lit = me.flash || (me.tool === 3 && d < 75); if (lit) { g.globalAlpha = .9; sprite(TAKARA[h.k].f, h.x, h.y + 3, 1); g.globalAlpha = 1; } const b = (time * 1.6 + h.k * .37) % 1; if (b < .5) star(h.x + Math.sin(h.k * 9 + (time * 1.6 | 0) * 5) * 3, h.y - 2, b < .12 || b > .38 ? 1 : 2, '#fff6b0'); }
  for (const a of pets) { const f = a.K.f[(a.step | 0) % 2], sq = a.born ? 1 + Math.sin(a.born / 14 * 6.3) * .3 : a.K.mv === 'walk' && !a.K.car && a.step % 2 ? 1 : 1; g.globalAlpha = a.K.mv === 'ghost' ? .82 : 1; sprite(f, a.x, a.y, a.dir, calm ? 1 : sq); g.globalAlpha = 1; }
  if (inS) { const f = HITO.f[(me.ground || me.climb) && me.walk ? (me.walk / 6 | 0) % 2 : 0]; if (me.soft) { g.fillStyle = '#ef4b4b'; for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff' : '#ef4b4b'; g.fillRect(Math.round(me.x) - 8 + i * 3.4, Math.round(me.y) - 20 + Math.abs(i - 2), 3.4, 4); } g.fillStyle = '#2a2233'; g.fillRect(Math.round(me.x) + 2, Math.round(me.y) - 17, 1, 11); }
    sprite(f, me.x, me.y, me.dir);
    // 手に もった 道具
    if (!me.soft) { g.save(); g.translate(Math.round(me.x) + me.dir * 4, Math.round(me.y) - 4); g.scale(me.dir, 1); g.rotate(me.swing ? 1.3 - me.swing * .22 : 0); const r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; if (me.tool === 0) { r('#b9793f', 0, -6, 1, 7); r('#a9b4c4', -1, -9, 3, 4); } else if (me.tool === 1) { r('#b9793f', 0, -7, 1, 8); r('#dfe6ee', 1, -8, 3, 4); } else if (me.tool === 2) { r('#b9793f', 0, -7, 1, 8); g.fillStyle = '#ffffffaa'; g.fillRect(-2, -13, 6, 6); g.strokeStyle = '#4aa3ff'; g.lineWidth = 1; g.strokeRect(-2.5, -13.5, 6, 6); } else { r('#ef4b4b', 0, -2, 4, 2); r('#ffe14d', 4, -3, 2, 4); } g.restore(); }
    if (!me.on) { const a = near1(5); if (a && !me.soft) { const y = Math.round(a.y - a.K.h - 5 + Math.sin(time * 6)); g.fillStyle = '#ffd23e'; g.fillRect(a.x - 2 | 0, y - 2, 5, 2); g.fillRect(a.x - 1 | 0, y, 3, 1); g.fillRect(a.x | 0, y + 1, 1, 1); } } }
  for (const b of bits) { g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
  // 明かり（溶岩、ホタル、車、ライト）
  g.globalCompositeOperation = 'lighter'; if (n) { for (let i = 0, c = 0; c < 14 && i < 60; i++) { const q = (i * 7919 + 131) % N, j = q - q % 3; if (T[j] === LAVA) { glow(j % BW, j / BW | 0, 24, '#ff6a1f33'); c++; } } for (const a of pets) { if (a.K.glow) glow(a.x - a.dir * 2, a.y - 2, 9 + Math.sin(a.t * .07) * 4, '#e9ff6a99'); if (a.K.car) glow(a.x + a.dir * (a.K.w / 2 + 6), a.y - 4, 13, '#fff0a077'); if (a.k === 'X') glow(a.x, a.y, 16, '#7affc455'); } } if (inS && me.tool === 3) glow(me.x + me.dir * 14, me.y - 4, n ? 46 : 26, n ? '#fff3b577' : '#fff3b533'); if (inS && n) glow(me.x, me.y - 4, 22, '#bcd0ff22'); g.globalCompositeOperation = 'source-over';
  g.drawImage(glass, -6, -4);
  if (scene === 'play' && mouse.over && !mouse.touch) { g.lineWidth = 1 / cam.s * 2; g.strokeStyle = mouse.down === 2 || tool === 11 ? '#ff5d4d' : '#fff'; if (tool >= 100) sprite(TAKARA[tool - 100].f, mouse.x, mouse.y, 1); else { const r = [HOUSE, TSEED].includes(TOOLS[tool][1]) ? 2 : TOOLS[tool][1] === ROAD ? 1.6 : size; g.beginPath(); g.arc(mouse.x, mouse.y, r + .5, 0, 7); g.stroke(); } }
  // セリフ
  g.textAlign = 'center'; g.font = `${Math.max(6, 20 / cam.s)}px "Mochiy Pop One",sans-serif`; g.lineJoin = 'round'; for (const w of words) { const y = w.o.y - (w.o.K ? w.o.K.h : 11) - 4 - (w.o === me.on ? 9 : 0); g.lineWidth = 6 / cam.s; g.strokeStyle = '#16292c'; g.strokeText(w.text, w.o.x, y); g.fillStyle = '#fff'; g.fillText(w.text, w.o.x, y); }
}

// ================= くりかえし =================
function update() {
  tick++; for (let i = 0; i < FAST; i++) step(); if (hissed) { hissed = 0; if (scene !== 'title') snd('steam'); }
  if (scene === 'play' && mouse.down) stroke();
  for (const a of pets) if (a !== me.on) live(a); if (scene === 'in') walk();
  for (const o of orn.concat(hid)) { if (o.y < BH - 3 && !solid(o.x, o.y + (orn.includes(o) ? 0 : 1))) o.y = Math.min(BH - 3, (o.y | 0) + 1); else if (orn.includes(o)) while (o.y > 14 && solid(o.x, o.y - 1)) o.y--; }
  for (const l of leaves.splice(0)) { const c = l[2]; bits.push({ x: l[0], y: l[1], vx: (rnd() - .5) * .6, vy: 0, t: 60, c: `rgb(${c & 255},${c >> 8 & 255},${c >> 16 & 255})`, f: 1 }); }
  if (bits.length > 600) bits.splice(0, bits.length - 600); for (const b of bits) { b.x += b.vx; b.y += b.vy; if (!b.f) b.vy += .05; else b.vy += .008; b.t--; } bits = bits.filter(b => b.t > 0); for (const w of words) w.t--; words = words.filter(w => w.t > 0);
  if (scene !== 'title') { if (tick % 20 === 0) { num = census(); look(); if (scene === 'in') $('rideT').textContent = me.on ? 'おりる' : near1(5) ? '乗る！' : 'ジャンプ'; } if (tick % 400 === 0) keep(); }
}
let was = 0, acc = 0; function loop(t) { requestAnimationFrame(loop); const d = Math.min(50, t - was || 16); was = t; acc += d; time += d / 1000; let n = 0; while (acc >= 16.6 && n++ < 3) { acc -= 16.6; update(); } if (acc > 50) acc = 0; draw(); }

$('go').onclick = begin; $('enter').onclick = enter; $('undo').onclick = back; $('goal').onclick = () => { if (goalK) { ok(goalK) ? call(goalK[0]) : wants(goalK); } };
$('night').onclick = () => { save.night = !save.night; nightText(); look(); snd('light'); }; $('set').onclick = () => { $('sets').hidden = !$('sets').hidden; };
$('fresh').onclick = () => { mark(); biome('start'); snd('set'); card(IKIMONO.W.pic, '新しい瓶！「戻す」で前の瓶にもどるよ', 2000); };
$('mute').onclick = () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); };
addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); addEventListener('pagehide', keep); cv.addEventListener('pointerdown', e => { mouse.touch = e.pointerType === 'touch'; });

// タイトルでは、森の 瓶に 生き物を 入れて 見せる
build(); clearBin(); SETS.mori[1](); for (const k of ['W', 'W', 'U', 'C', 'K', 'Z', 'M', 'T2', 'R']) { const p = spot(IKIMONO[k]); if (p) pets.push(pet(k, ...p)); } fit(); requestAnimationFrame(loop);
if (document.fonts) document.fonts.ready.then(fit);
}
