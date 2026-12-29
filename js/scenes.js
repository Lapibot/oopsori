import * as R from "./rig.js";
import { Actor, Hen, Balloon, mount, wagon, bubble, calm } from "./actors.js";
import { play } from "./sound.js";
import { t as T, he } from "./i18n.js";
const PI = Math.PI;

const cloud = (c, x, y, s) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 46 * s, 0, PI * 2); c.arc(x + 56 * s, y - 20 * s, 58 * s, 0, PI * 2); c.arc(x + 122 * s, y, 44 * s, 0, PI * 2); c.roundRect(x - 46 * s, y - 2 * s, 212 * s, 48 * s, 24 * s); c.fill(); };
function tree(c, x, y, r) {
  c.fillStyle = "#8a6a48"; c.fillRect(x - 5, y, 10, r + 12);
  c.fillStyle = "#7cc98a"; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();
  c.fillStyle = "#93d79c"; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, PI * 2); c.fill();
}
function flower(c, x, y, col, t, i) {
  const sw = Math.sin(t * 1.4 + i) * 4;
  c.lineCap = "round"; c.strokeStyle = "#3f9a3a"; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - 20, x + sw, y - 38); c.stroke();
  c.fillStyle = col; c.strokeStyle = R.INK; c.lineWidth = 3;
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2 + i; c.beginPath(); c.arc(x + sw + Math.cos(a) * 11, y - 38 + Math.sin(a) * 11, 8, 0, PI * 2); c.fill(); c.stroke(); }
  R.blob(x + sw, y - 38, 6, "#ff9f1c", 3);
}
const tuft = (c, x, y) => { c.lineCap = "round"; c.strokeStyle = "#4fa844"; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 18, y - 20); c.moveTo(x, y); c.lineTo(x, y - 26); c.moveTo(x + 12, y); c.lineTo(x + 18, y - 20); c.stroke(); };

export function hero(cv) {
  const ori = new Actor("ori", 0, -46), roni = new Actor("roni", 0), ella = new Actor("ella", 0), adiel = new Actor("adiel", 0);
  const kids = [roni, ella, adiel], ball = new Balloon();
  const hens = [new Hen("W", 0, 62), new Hen("Gi", 0, 88), new Hen("K", 0, 40)];
  let wx = 0, narrow = false;
  const place = (w, h, u, ox, flip) => {
    narrow = w < 820;
    const c = narrow ? 0 : -50;
    wx = c - 330; roni.x = c - 118; ella.x = c + 100; adiel.x = c + 318;
    const L = -ox / u, at = (d) => (flip ? (w - ox) / u - d : L + d);
    [62, 88, 40].forEach((y, i) => (hens[i].y = narrow ? [48, 86, 28][i] / u : y));
    hens[0].home = hens[0].x = narrow ? c - 250 : at(190); hens[1].home = hens[1].x = narrow ? c - 60 : at(640); hens[2].home = hens[2].x = narrow ? c + 90 : at(400);
  };
  const S = mount(cv, {
    view: (w, h) => {
      const nar = w < 820, u = nar ? Math.min(w / 940, 0.8) : Math.min((w * 0.56) / 900, h / 760, 1.05);
      const ox = nar ? w * 0.51 : he ? w + 112 * u - Math.min(w - 455 * u, w * 0.71) : Math.min(w - 455 * u, w * 0.71), oy = nar ? h - 146 : h - 165 * u; // on a phone the button gets the grass in front of them
      place(w, h, u, ox, he && !nar);
      return { u, ox, oy };
    },
    frame: (t, dt, S) => {
      const c = S.ctx, L = -S.ox / S.u, Rr = (S.w - S.ox) / S.u, top = -S.oy / S.u, bot = (S.h - S.oy) / S.u, W = Rr - L;
      const g = c.createLinearGradient(0, top, 0, 0); g.addColorStop(0, "#5fbdf2"); g.addColorStop(1, "#d9f4ff"); c.fillStyle = g; c.fillRect(L, top, W, bot - top);
      const drift = calm.matches ? 0 : t;
      for (const [f, y, s, v] of [[0.08, 0.2, 0.9, 7], [0.46, 0.12, 0.7, 5], [0.78, 0.2, 1.05, 6]]) { const span = W + 500; cloud(c, L - 250 + ((f * span + drift * v) % span), top * (1 - y), s); }
      // far hills
      c.fillStyle = "#c4ecb0"; c.beginPath(); c.moveTo(L, -90); c.bezierCurveTo(L + W * 0.2, -330, L + W * 0.36, -210, L + W * 0.5, -150); c.bezierCurveTo(L + W * 0.66, -380, L + W * 0.86, -330, Rr, -130); c.lineTo(Rr, 40); c.lineTo(L, 40); c.fill();
      for (const [f, y, r] of [[0.16, -276, 40], [0.205, -262, 28], [0.47, -196, 32], [0.93, -262, 36]]) tree(c, L + W * f, y, r);
      c.lineWidth = 6; c.strokeStyle = R.INK; c.lineJoin = "round"; c.fillStyle = "#a9e08a";
      c.beginPath(); c.moveTo(L - 20, -96); c.bezierCurveTo(L + W * 0.14, -205, L + W * 0.3, -190, L + W * 0.42, -72); c.bezierCurveTo(L + W * 0.6, -190, L + W * 0.8, -200, Rr + 20, -80); c.lineTo(Rr + 20, 60); c.lineTo(L - 20, 60); c.closePath(); c.fill(); c.stroke();
      const gg = c.createLinearGradient(0, -80, 0, bot); gg.addColorStop(0, "#7fce5c"); gg.addColorStop(1, "#74c653"); c.fillStyle = gg;
      c.beginPath(); c.moveTo(L - 20, -74); c.bezierCurveTo(L + W * 0.3, -88, L + W * 0.6, -60, Rr + 20, -80); c.lineTo(Rr + 20, bot + 20); c.lineTo(L - 20, bot + 20); c.closePath(); c.fill(); c.stroke();
      for (let i = 0; i < 9; i++) tuft(c, L + W * (0.04 + i * 0.115), i % 2 ? -22 : (96 + (i % 3) * 12) * (narrow ? 1.9 : 1));
      [["#ff7eb0", 0.03, 60], ["#ffd23f", 0.24, 10], ["#ffffff", 0.4, 104], ["#ff7eb0", 0.62, 112], ["#ffd23f", 0.97, 70]].forEach(([col, f, y], i) => flower(c, L + W * f, narrow ? y * 1.9 : y, col, calm.matches ? 0 : t, i));
      R.shadow(roni.x, 0, 62); R.shadow(ella.x, 0, 68); R.shadow(adiel.x, 0, 74);
      roni.arms = (p) => { p.aL = 38; };
      wagon(c, t, S.ptr, ori, roni, ball, wx);
      for (const k of kids) k.draw(t, S.ptr);
      for (const h of [...hens].sort((a, b) => a.y - b.y)) { R.shadow(h.x, h.y, 42); h.draw(t, dt); }
      if (!calm.matches) { const bx = L + W * (0.5 + 0.12 * Math.sin(t * 0.37)), by = -250 + Math.sin(t * 1.1) * 46; R.drawButterfly({ x: bx, y: by, flap: Math.abs(Math.sin(t * 11)), land: 0 }); }
      const px = Math.max(30, 17 / S.u);
      for (const k of [...kids, ori]) { const l = k.line(t); if (l) { const half = l.length * px * 0.29 + px, x = Math.max(L + half, Math.min(Rr - half, k.x)); bubble(c, x, k.id === "ori" ? k.y - 172 : Math.min(0, k.p.y) + R.CH[k.id].s * -(k.id === "adiel" ? 330 : 305), l, px, 1); } }
    },
    hot: (p) => ball.hit(p) || [...hens, ...kids, ori].some((k) => k.hit(p)),
    tap: (p, t) => {
      if (ball.hit(p)) { if (ball.pop(t)) { ori.pokeT = t; ori.n = 0; } return; }
      (hens.find((k) => k.hit(p)) || [ori, ...kids].find((k) => k.hit(p)))?.poke(t);
    },
  });
  return S;
}

// Everybody walks home along the bottom of every page
export function parade(cv) {
  const ori = new Actor("ori", 0, -46), roni = new Actor("roni", 0, 0, { walk: 1 }), ella = new Actor("ella", 0, 0, { walk: 1 }), adiel = new Actor("adiel", 0, 0, { walk: 1 });
  const ball = new Balloon(), hens = ["W", "B", "K", "S", "Gi"].map((id, i) => new Hen(id, 0, i % 2 ? 6 : -4, { run: 0.001, s: 0.72 }));
  let x = 0;
  mount(cv, {
    view: (w, h) => ({ u: h / 440, ox: 0, oy: h - 34 * (h / 440) }),
    frame: (t, dt, S) => {
      const W = S.w / S.u, span = W + 1900;
      x = calm.matches ? Math.min(W - 80, 1500) : (x || W * 0.72) + 105 * dt; if (x > span) x = -40;
      for (const a of [roni, ella, adiel]) a.walk = calm.matches ? 0 : 1;
      roni.x = x; ella.x = x - 430; adiel.x = x - 640; roni.arms = (p) => { p.aL = 38; };
      for (const a of [roni, ella, adiel]) R.shadow(a.x, 0, 62);
      wagon(S.ctx, t, S.ptr, ori, roni, ball, x - 212); roni.draw(t, S.ptr); ella.draw(t, S.ptr); adiel.draw(t, S.ptr);
      hens.forEach((h, i) => { h.x = x - 800 - i * 118 - Math.sin(t * 2 + i) * 9; h.draw(t, 0); });
      for (const k of [roni, ella, adiel, ori]) { const l = k.line(t); if (l) bubble(S.ctx, k.x, k === ori ? -215 : Math.min(0, k.p.y) - (k === adiel ? 330 : 300) * R.CH[k.id].s, l, 17 / S.u, 1); }
    },
    hot: (p) => ball.hit(p) || [ori, roni, ella, adiel, ...hens].some((k) => k.hit(p)),
    tap: (p, t) => { if (ball.hit(p)) { if (ball.pop(t)) { ori.pokeT = t; ori.n = 0; } return; } [ori, roni, ella, adiel, ...hens].find((k) => k.hit(p))?.poke(t); },
  });
}

// ---------- the button that says do not press
const COLS = ["#ff3d4a", "#ffd23f", "#3b82f6", "#34b36b", "#b79cf2", "#ff7eb0", "#3ec6c0"];
const after = ["We did say.", "It says do not press.", "Ori, no.", "Again? Really?", "That was the button.", "Nobody ever reads the sign."];
export function button(el, sign, say) {
  let busy = false, n = 0;
  const layer = () => { const cv = document.createElement("canvas"); cv.className = "oops-layer"; cv.setAttribute("aria-hidden", "true"); document.body.append(cv); return cv; };
  function overlay(len, view, frame) {
    const cv = layer(), t0 = performance.now() / 1000;
    mount(cv, { view, frame: (t, dt, S) => frame(t - t0, dt, S, t) });
    setTimeout(() => cv.remove(), len * 1000);
  }
  const acts = [
    { say: "Ori pressed the button. There are now some balloons.", len: 6.5, go(len) {
      play("whoosh"); const bs = Array.from({ length: 34 }, (_, i) => ({ f: Math.random(), d: Math.random() * 2, v: 260 + Math.random() * 170, col: COLS[i % 7], s: Math.random() * 6 }));
      overlay(len, (w) => ({ u: w < 700 ? 0.6 : 0.95, ox: 0, oy: 0 }), (k, dt, S) => { for (const b of bs) { const y = S.h / S.u + 160 - Math.max(0, k - b.d) * b.v * 1.25, x = b.f * (S.w / S.u) + Math.sin(k * 1.6 + b.s) * 24; R.drawBalloon({ a: [x + 8, y + 210], b: [x, y], col: b.col }); } });
    } },
    { say: "That was the hens. All five of them, twice.", len: 5.6, go(len) {
      play("clucks"); const hs = Array.from({ length: 10 }, (_, i) => new Hen(["W", "B", "K", "S", "Gi"][i % 5], -120 - i * 135, -(i % 3) * 26, { run: 640 + (i % 4) * 40, s: 1.05 }));
      hs.sort((a, b) => a.y - b.y); overlay(len, (w, h) => { const u = w < 700 ? 0.55 : 0.9; return { u, ox: 0, oy: h - 24 }; }, (k, dt, S, t) => hs.forEach((h) => { h.y0 ??= h.y; h.y = h.y0 - Math.abs(Math.sin(t * 13 + h.y0)) * 26; h.draw(t, dt); }));
    } },
    { say: "Everything is upside down. It will pass.", len: 4.4, go(len) {
      play("boing3"); const m = document.querySelector("main"), b = m.getBoundingClientRect(); m.style.transformOrigin = `50% ${innerHeight / 2 - b.top}px`; m.classList.add("oops-flip"); setTimeout(() => m.classList.remove("oops-flip"), (len - 1) * 1000);
    } },
    { say: "Ori pressed the light.", len: 5.2, go(len) {
      play("cork"); const E = [["adiel", 0.24, 0.42], ["ella", 0.72, 0.34], ["roni", 0.55, 0.66], ["ori", 0.34, 0.74]];
      const cvs = layer(); cvs.classList.add("oops-dark"); const t0 = performance.now() / 1000;
      mount(cvs, { view: (w, h) => ({ u: w < 700 ? 1 : 1.7, ox: 0, oy: 0 }), frame: (t, dt, S) => { const k = t - t0; E.forEach(([id, fx, fy], i) => { if (k < 0.6 + i * 0.5) return; const x = (fx * S.w) / S.u, y = (fy * S.h) / S.u, sh = (t * 0.9 + i * 1.3) % 2.6 < 0.13; for (const sd of [-1, 1]) { if (sh) { S.ctx.strokeStyle = "#fff"; S.ctx.lineWidth = 3; S.ctx.beginPath(); S.ctx.moveTo(x + sd * 17 - 9, y); S.ctx.lineTo(x + sd * 17 + 9, y); S.ctx.stroke(); } else { R.ell(x + sd * 17, y, 12, 14, 0, "#fff", 0); R.blob(x + sd * 17 + Math.sin(t * 1.4 + i) * 4, y + 1, 6, "#1a1230", 0); } } }); } });
      setTimeout(() => cvs.classList.add("out"), (len - 0.5) * 1000); setTimeout(() => cvs.remove(), len * 1000);
    } },
    { say: "Nobody ordered the penguins.", len: 7, go(len) {
      play("boing2"); overlay(len, (w, h) => ({ u: w < 700 ? 0.55 : 0.85, ox: 0, oy: h - 16 }), (k, dt, S, t) => { const W = S.w / S.u; for (let i = 0; i < 9; i++) R.drawPenguin(W + 100 + i * 165 - k * (W + 1700) / 6.4, -Math.abs(Math.sin(t * 6 + i)) * 12, 1, 0.2); });
    } },
  ];
  el.addEventListener("click", () => {
    if (busy) return; busy = true;
    const list = calm.matches ? acts.filter((a, i) => i !== 2) : acts, a = list[n % list.length];
    el.classList.add("down"); play("thump"); say(T(a.say)); a.go(a.len);
    setTimeout(() => el.classList.remove("down"), 260);
    setTimeout(() => { busy = false; sign.textContent = T(after[n % after.length]); n++; }, a.len * 1000);
  });
}
