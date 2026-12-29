import * as R from "./rig.js";
import { play } from "./sound.js";
import { t as T } from "./i18n.js";
const { clamp, sm } = R;
export const calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---------- one character that idles, looks at the pointer and reacts to a tap
const REACT = {
  ori: { len: 1.5, say: ["Oops!", "Ba!", "Oops!"], snd: "giggle" },
  adiel: { len: 1.7, say: ["That was very high.", "I am very brave.", "I meant to do that."], snd: "boing" },
  ella: { len: 1.7, say: ["I have a plan.", "I have another plan.", "It was a good plan."], snd: "boing2" },
  roni: { len: 1.3, say: ["", "", "Hm."], snd: "whoosh" },
};
export class Actor {
  constructor(id, x, y = 0, o = {}) {
    Object.assign(this, { id, x, y, walk: 0, hold: null, seed: R.CH[id].ph, gx: 0, gy: 0, pokeT: -99, n: -1 }, o);
  }
  poke(t) {
    if (t - this.pokeT < 0.5) return false;
    this.pokeT = t; this.n = (this.n + 1) % 3;
    play(REACT[this.id].snd);
    return true;
  }
  line(t) { const r = REACT[this.id]; return this.n >= 0 && t - this.pokeT < r.len + 0.9 ? T(r.say[this.n]) : ""; }
  pose(t, look) {
    const id = this.id, k = t - this.pokeT, r = REACT[id], busy = k < r.len, still = calm.matches;
    const p = { x: this.x, y: this.y, rot: 0, sq: 1 + (still ? 0 : 0.012 * Math.sin(t * 2.3 + this.seed * 2)), eyes: "open", mouth: "smile", lx: 0, ly: 0, aL: 14, aR: 14, tL: null, tR: null, ph: t * 9 + this.seed, amp: this.walk };
    p.aL += 3 * Math.sin(t * 1.9 + this.seed); p.aR += 3 * Math.sin(t * 1.9 + this.seed + 1);
    if (this.walk) { p.y -= Math.abs(Math.sin(p.ph)) * 5; p.aL += Math.sin(p.ph) * 14; p.aR -= Math.sin(p.ph) * 14; }
    // eyes: follow the pointer, otherwise wander
    let goal = look ? R.lookVec(id, p, look) : [Math.sin(t * 0.43 + this.seed * 3) * 0.7, Math.sin(t * 0.31 + this.seed) * 0.3];
    this.gx += (goal[0] - this.gx) * 0.14; this.gy += (goal[1] - this.gy) * 0.14;
    p.lx = this.gx; p.ly = this.gy;
    if (id === "ori") { p.mouth = Math.sin(t * 0.7) > 0.2 ? "laugh" : "smile"; if (!this.hold) p.aR = 40; }
    if (busy) {
      const u = sm(clamp(k / 0.18, 0, 1)) * sm(clamp((r.len - k) / 0.3, 0, 1));
      const hop = (h, d) => { const j = still ? null : R.jmp(k, 0.2, d, h); if (j) { p.y -= j.y; p.sq *= j.sq; } };
      p.eyes = "happy"; p.mouth = "laugh";
      if (id === "adiel") { hop(26, 0.34); p.aL += 128 * u; p.aR += 128 * u; }                       // a very good jumper
      if (id === "ella") { hop(60, 0.46); p.aR += (128 + 18 * Math.sin(t * 14)) * u; p.eyes = "open"; }
      if (id === "roni") { hop(150, 0.7); if (!still) p.rot = 360 * sm(clamp((k - 0.22) / 0.66, 0, 1)); p.aL += 70 * u; p.aR += 70 * u; p.mouth = "smile"; }
      if (id === "ori") { p.sq *= 1 + 0.05 * Math.sin(t * 22) * u; p.aL += (90 + 35 * Math.sin(t * 20)) * u; if (!this.hold) p.aR += (70 + 35 * Math.sin(t * 20 + 2)) * u; }
    }
    p.eyes = R.blink(id, p.eyes);
    if (this.arms) this.arms(p);
    if (this.hold) p.tR = this.hold;
    return (this.p = p);
  }
  draw(t, look) { R.drawChar(this.id, this.pose(t, look)); }
  hit(pt) { const s = R.CH[this.id].s, h = this.id === "ori" ? 215 : 300; return Math.abs(pt[0] - this.x) < 95 * s && pt[1] < this.y + 20 && pt[1] > this.y - h * s; }
}

// ---------- a hen that potters about
export class Hen {
  constructor(id, x, y, o = {}) { Object.assign(this, { id, x, y, s: 0.8, dir: 1, home: x, range: 90, seed: x * 0.017 + y, pokeT: -99 }, o); }
  poke(t) { this.pokeT = t; play("bawk", 0.5); return true; }
  draw(t, dt) {
    const k = t - this.pokeT, scared = k < 1.1, go = Math.sin(t * 0.5 + this.seed * 3) > 0.1 && !calm.matches;
    if (this.run) this.x += this.run * dt * this.dir;
    else if (go) { this.x += this.dir * 26 * dt; if (Math.abs(this.x - this.home) > this.range) this.dir = this.x > this.home ? -1 : 1; }
    const s2 = Math.sin(t * 1.7 + this.seed), pk = !go && !scared && s2 > 0.6 ? Math.sin(((s2 - 0.6) / 0.4) * Math.PI / 2) : 0;
    R.drawHen({ id: this.id, vis: true, x: this.x, y: this.y - (scared ? Math.abs(Math.sin(k * 9)) * 40 * (1 - k / 1.1) : 0), s: this.s, dir: this.dir, walk: this.run ? 1 : go ? 0.6 : 0, ph: this.run ? this.x / 15 : t * 9 + this.seed, peck: pk, flap: scared || this.run ? 0.8 : 0, eyes: scared || this.run ? "wide" : "open", open: scared, neck: scared ? 1 : 0 });
  }
  hit(pt) { return Math.abs(pt[0] - this.x) < 70 * this.s && Math.abs(pt[1] - this.y + 70 * this.s) < 85 * this.s; }
}

// ---------- speech
export function bubble(ctx, x, y, text, px, u) {
  if (!text) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
  ctx.font = `600 ${px}px Fredoka, Rubik, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + px * 1.3, h = px * 1.9;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h - px * 0.6, w, h, h / 2.4);
  ctx.fillStyle = "#fffdf5"; ctx.strokeStyle = R.INK; ctx.lineWidth = px * 0.24; ctx.lineJoin = "round"; ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-px * 0.5, -px * 0.7); ctx.lineTo(0, px * 0.15); ctx.lineTo(px * 0.5, -px * 0.7); ctx.stroke(); ctx.fill();
  ctx.fillStyle = R.INK; ctx.fillText(text, 0, -h / 2 - px * 0.55);
  ctx.restore();
}

// ---------- a canvas that draws itself while it is on screen
export function mount(cv, { view, frame, tap, hot }) {
  const ctx = cv.getContext("2d");
  const S = { w: 0, h: 0, u: 1, ox: 0, oy: 0, ptr: null, ctx };
  let seen = false, raf = 0, last = 0;
  const fit = () => {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    Object.assign(S, { w, h, d }, view(w, h));
    if (!raf) draw(performance.now());
  };
  const toWorld = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) * (S.w / b.width) - S.ox) / S.u, ((e.clientY - b.top) * (S.h / b.height) - S.oy) / S.u]; };
  function draw(now) {
    const t = now / 1000, dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(S.d * S.u, 0, 0, S.d * S.u, S.d * S.ox, S.d * S.oy);
    R.use(ctx, t); frame(t, dt, S);
  }
  const loop = (now) => { draw(now); raf = seen ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(fit).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(loop); }).observe(cv);
  addEventListener("pointermove", (e) => {
    if (!seen || e.pointerType === "touch") return;
    S.ptr = toWorld(e);
    if (hot && e.target === cv) cv.style.cursor = hot(S.ptr) ? "pointer" : "";
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => (S.ptr = null));
  if (tap) cv.addEventListener("click", (e) => tap(toWorld(e), performance.now() / 1000, S));
  document.fonts?.ready.then(fit);
  fit();
  return S;
}

// Ori's red balloon: pops when tapped, and there is always another one
export class Balloon {
  constructor(o = {}) { Object.assign(this, { popT: -99, bx: 0, by: 0, s: 1 }, o); }
  draw(t, hand, dx = -26, len = 190) {
    const k = t - this.popT, g = k < 0.9 ? 0 : sm(clamp((k - 0.9) / 0.6, 0, 1)), ctx = this.ctx;
    this.bx = hand[0] + dx + (calm.matches ? 0 : Math.sin(t * 1.6) * 12); this.by = hand[1] - len + (calm.matches ? 0 : Math.sin(t * 1.1) * 5);
    if (g > 0) {
      ctx.save(); ctx.translate(hand[0], hand[1]); ctx.scale(g, g); ctx.translate(-hand[0], -hand[1]);
      R.drawBalloon({ a: hand, b: [this.bx, this.by], col: this.col }); ctx.restore();
    } else if (k < 0.35) {
      ctx.save(); ctx.strokeStyle = "#ff3d4a"; ctx.lineWidth = 9; ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 40 + k * 260; ctx.beginPath(); ctx.moveTo(this.bx + Math.cos(a) * r, this.by + Math.sin(a) * r); ctx.lineTo(this.bx + Math.cos(a) * (r + 26 * (1 - k / 0.35)), this.by + Math.sin(a) * (r + 26 * (1 - k / 0.35))); ctx.stroke(); }
      ctx.restore();
    }
  }
  hit(pt) { return Math.hypot(pt[0] - this.bx, pt[1] - this.by) < 66; }
  pop(t) { if (t - this.popT < 1.5) return false; this.popT = t; play("pop"); return true; }
}

// ---------- the wagon with Ori in it, and somebody pulling
export function wagon(ctx, t, look, ori, puller, balloon, wx) {
  ori.x = wx - 6;
  if (puller) puller.pose(t, look);
  const hand = puller ? R.angPt(puller.id, puller.p, -1, puller.p.aL) : [wx + 150, -96];
  R.drawWagon({ wx, handle: hand }, false);
  const wave = Math.sin(t * 1.7) * 4;
  ori.hold = [wx + 58, ori.y - 74 + wave];
  balloon.ctx = ctx; balloon.draw(t, ori.hold, 14, 176);
  ori.draw(t, look);
  R.drawWagon({ wx, handle: hand }, true);
}

// ---------- single portraits: <canvas data-cast="ori">
export function portrait(cv) {
  const id = cv.dataset.cast, ctx = cv.getContext("2d");
  if (id === "hens") {
    const hs = [["W", -190], ["B", -95], ["K", 10], ["S", 110], ["Gi", 205]].map(([h, x], i) => new Hen(h, x, i % 2 ? -26 : 0, { range: 26, s: 0.95, dir: i % 2 ? -1 : 1 })).sort((a, b) => a.y - b.y);
    return mount(cv, { view: (w, h) => { const u = Math.min(w / 580, h / 220); return { u, ox: w / 2, oy: h - 16 * u }; }, frame: (t, dt) => hs.forEach((x) => { R.shadow(x.x, x.y, 50); x.draw(t, dt); }), hot: (p) => hs.some((x) => x.hit(p)), tap: (p, t) => (hs.findLast((x) => x.hit(p)) || hs[2]).poke(t) });
  }
  if (id === "penguin") {
    let pk = -99;
    return mount(cv, { view: (w, h) => { const u = Math.min(w / 240, h / 240); return { u, ox: w / 2, oy: h - 18 * u }; }, frame: (t) => { const k = t - pk, f = k < 1.2; R.shadow(0, 0, 60); R.drawPenguin(0, f ? -Math.abs(Math.sin(k * 7)) * 26 : 0, 1, f ? 0.7 + 0.3 * Math.sin(k * 30) : 0); }, hot: () => true, tap: (p, t) => { pk = t; play("boing3"); } });
  }
  const a = new Actor(id, 0), ball = id === "ori" ? new Balloon({ ctx }) : null, tall = ball ? 400 : 350;
  return mount(cv, {
    view: (w, h) => { const u = Math.min(w / 310, h / tall); return { u, ox: w / 2, oy: h - 18 * u }; },
    frame: (t, dt, S) => {
      R.shadow(0, 0, 70);
      if (ball) { a.hold = [66, -96 + Math.sin(t * 1.7) * 4]; ball.draw(t, a.hold, 10, 196); }
      a.draw(t, S.ptr);
      const l = a.line(t); if (l) bubble(ctx, 0, ball ? -190 : Math.min(0, a.p.y) - R.CH[id].s * (id === "adiel" ? 330 : 300), l, 17 / S.u, 1);
    },
    hot: (p) => a.hit(p) || ball?.hit(p),
    tap: (p, t) => { if (ball?.hit(p) && ball.pop(t)) { a.pokeT = t; a.n = 0; } else a.poke(t); },
  });
}
