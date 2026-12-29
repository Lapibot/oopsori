// The show's own drawing code, so the characters on the site are the ones in the cartoon.
let c = null, T = 0, FT = 0;
export const use = (ctx, t) => { c = ctx; T = FT = t; };
const G = 0;
const INK = "#33264d";
const PI = Math.PI;
// ---------- small maths
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (x) => x * x * (3 - 2 * x);
const EZ = {
  lin: (x) => x,
  io: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
};
// numeric track: [[time, value, easeIntoThisKey], ...]
function tr(t, k) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t < k[i][0]) {
      const a = k[i - 1], b = k[i];
      const u = (t - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * EZ[b[2] || "io"](u);
    }
  }
  return k[k.length - 1][1];
}
// step track for names (eyes, mouth)
function st(t, k) {
  let v = k[0][1];
  for (const e of k) { if (t >= e[0]) v = e[1]; else break; }
  return v;
}
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const env = (t, a, b, f = 0.35) => sm(clamp((t - a) / f, 0, 1) * clamp((b - t) / f, 0, 1));
const seg = (t, a, b) => sm(clamp((t - a) / (b - a), 0, 1));
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const rotPt = (h, deg) => { const r = (deg * PI) / 180; return [h * Math.sin(r), -h * Math.cos(r)]; };

// one jump: anticipation, air (stretch), landing squash
function jmp(t, t0, dur, h) {
  if (t < t0 - 0.2 || t > t0 + dur + 0.28) return null;
  if (t < t0) { const u = (t - (t0 - 0.2)) / 0.2; return { y: 0, sq: 1 - 0.15 * Math.sin((u * PI) / 2) }; }
  if (t <= t0 + dur) { const u = (t - t0) / dur; return { y: h * 4 * u * (1 - u), sq: 1 + 0.09 * Math.sin(PI * u) }; }
  const u = (t - t0 - dur) / 0.28;
  return { y: 0, sq: 1 - 0.15 * Math.sin(PI * u) * (1 - u * 0.5) };
}
function jumps(t, list) {
  let y = 0, sq = 1;
  for (const [t0, dur, h] of list) { const r = jmp(t, t0, dur, h); if (r) { y += r.y; sq *= r.sq; } }
  return { y, sq };
}
// a "take": dip, pop, settle, used at every change of mood
function take(t, list) {
  let sq = 1;
  for (const t0 of list) {
    const u = (t - t0) / 0.45;
    if (u < 0 || u > 1) continue;
    sq *= u < 0.35 ? 1 - 0.12 * Math.sin((PI * u) / 0.35) : 1 + 0.08 * Math.sin((PI * (u - 0.35)) / 0.65);
  }
  return sq;
}

// ---------- the cast
const CH = {
  adiel: { s: 1.0, skin: "#f3c49b", shirt: "#3b82f6", pants: "#27418f", shoe: "#e8483f", hair: "#5e3718", hairHi: "#8a5a2e", iris: "#6b4a2b", kind: "boy", ph: 0.3 },
  ella: { s: 0.92, skin: "#f8d2ae", shirt: "#ff7eb0", pants: "#f8d2ae", shoe: "#7c4dff", hair: "#3a2418", hairHi: "#6a4630", iris: "#4d7a3a", kind: "girl", girl: true, ph: 1.7 },
  roni: { s: 0.86, skin: "#f6cba6", shirt: "#34b36b", pants: "#f6cba6", skirt: "#f2a516", shoe: "#2f6fd6", hair: "#e8662a", hairHi: "#ff9450", iris: "#3f7fb5", kind: "curly", girl: true, ph: 2.9 },
  ori: { s: 0.68, skin: "#f9d6b8", shirt: "#b79cf2", pants: "#b79cf2", shoe: "#ffffff", hair: "#8a5a2b", hairHi: "#b98445", iris: "#6b4a2b", kind: "baby", girl: true, ph: 4.1 },
};
const GEO = {
  kid: { shx: 44, shy: -140, arm: 88, head: -215 },
  baby: { shx: 36, shy: -70, arm: 62, head: -135 },
};
const geo = (id) => (CH[id].kind === "baby" ? GEO.baby : GEO.kid);
const scl = (id, p) => { const s = CH[id].s; return [s * (1 + (1 - p.sq) * 0.6), s * p.sq]; };
function loc2w(id, p, lx, ly) {
  const [sx, sy] = scl(id, p);
  const X = lx * sx, Y = ly * sy, r = (p.rot * PI) / 180;
  return [p.x + X * Math.cos(r) - Y * Math.sin(r), p.y + X * Math.sin(r) + Y * Math.cos(r)];
}
function angPt(id, p, side, ang) {
  const g = geo(id), a = (ang * PI) / 180;
  return loc2w(id, p, side * g.shx + side * Math.sin(a) * g.arm, g.shy + Math.cos(a) * g.arm);
}
function reach(id, p, side, goal, max) {
  const g = geo(id), sh = loc2w(id, p, side * g.shx, g.shy);
  const dx = goal[0] - sh[0], dy = goal[1] - sh[1], n = Math.hypot(dx, dy) || 1, m = max * CH[id].s;
  return n <= m ? goal : [sh[0] + (dx / n) * m, sh[1] + (dy / n) * m];
}
const ankle = (id, p, side) => loc2w(id, p, side * 22, -10);
const headPt = (id, p) => loc2w(id, p, 0, geo(id).head);
function lookVec(id, p, pt) {
  if (!pt) return [0, 0];
  const h = headPt(id, p), dx = pt[0] - h[0], dy = pt[1] - h[1], n = Math.hypot(dx, dy) || 1;
  return [dx / n, dy / n];
}
const blink = (id, eyes) => (eyes === "open" && (FT * 0.9 + CH[id].ph * 1.3) % 3.1 < 0.11 ? "blink" : eyes);

// ---------- drawing
function limb(x1, y1, x2, y2, w, col, bend) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy) || 1;
  c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx - (dy / n) * bend, my + (dx / n) * bend, x2, y2);
  c.strokeStyle = INK; c.lineWidth = w + 9; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
function blob(x, y, r, fill, lw = 5) {
  c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fillStyle = fill; c.fill();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
}
function ell(x, y, rx, ry, rot, fill, lw = 5) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, PI * 2); c.fillStyle = fill; c.fill();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); }
}
function rrect(x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
  c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
}

// darker / lighter version of a hex colour
function tone(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(clamp(k > 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255));
  return "rgb(" + f(n >> 16) + "," + f((n >> 8) & 255) + "," + f(n & 255) + ")";
}
function vol(col, x0, x1) {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, tone(col, 1.12)); g.addColorStop(0.55, col); g.addColorStop(1, tone(col, 0.8));
  return g;
}

function drawFace(p, d) {
  const ox = p.lx * 7, oy = p.ly * 5;
  c.fillStyle = "rgba(255,110,125,0.42)";
  c.beginPath(); c.arc(-42, 18, 12, 0, PI * 2); c.arc(42, 18, 12, 0, PI * 2); c.fill();
  for (const sd of [-1, 1]) {
    const x = sd * 25 + ox, y = -4 + oy;
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 5;
    if (p.eyes === "open") {
      const ex = sd * 25 + ox * 0.35, ey = -4 + oy * 0.35;
      c.beginPath(); c.ellipse(ex, ey, 12.5, 14.5, 0, 0, PI * 2); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3; c.stroke();
      c.save(); c.clip();
      c.fillStyle = d.iris; c.beginPath(); c.arc(ex + ox * 0.6, ey + oy * 0.6 + 1, 9, 0, PI * 2); c.fill();
      c.fillStyle = INK; c.beginPath(); c.arc(ex + ox * 0.6, ey + oy * 0.6 + 1, 5, 0, PI * 2); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(ex + ox * 0.6 - 3, ey + oy * 0.6 - 3, 3, 0, PI * 2); c.fill();
      c.restore();
      c.lineWidth = 5; c.beginPath(); c.arc(ex, ey + 1, 13.5, PI * 1.15, PI * 1.85); c.stroke();
      if (d.girl) { c.lineWidth = 3.5; c.beginPath(); c.moveTo(ex + sd * 11, ey - 9); c.lineTo(ex + sd * 18, ey - 15); c.moveTo(ex + sd * 13, ey - 4); c.lineTo(ex + sd * 21, ey - 7); c.stroke(); }
      c.lineWidth = 4.5; c.strokeStyle = d.hair; c.beginPath(); c.moveTo(ex - 11, ey - 23 - (p.mouth === "sad" ? sd * 4 : 0)); c.quadraticCurveTo(ex, ey - 29, ex + 11, ey - 23 + (p.mouth === "sad" ? sd * 4 : 0)); c.stroke();
    } else if (p.eyes === "wide") {
      c.beginPath(); c.ellipse(x - ox * 0.4, y - oy * 0.4, 13, 15, 0, 0, PI * 2); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3.5; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(x + ox * 0.3, y + oy * 0.3, 6, 0, PI * 2); c.fill();
      c.lineWidth = 4.5; c.beginPath(); c.moveTo(x - 11, y - 27); c.quadraticCurveTo(x, y - 33, x + 11, y - 27); c.stroke();
    } else if (p.eyes === "happy") {
      c.beginPath(); c.arc(x, y + 5, 10, PI * 1.12, PI * 1.88); c.stroke();
    } else if (p.eyes === "shut") {
      c.beginPath(); c.arc(x, y - 6, 10, PI * 0.12, PI * 0.88); c.stroke();
      c.beginPath(); c.moveTo(x - sd * 13, y - 24); c.lineTo(x + sd * 9, y - 17); c.stroke();
    } else {
      c.beginPath(); c.moveTo(x - 9, y + 1); c.lineTo(x + 9, y + 1); c.stroke();
    }
  }
  const mx = ox * 0.5, my = oy * 0.4;
  // nose, freckles
  c.strokeStyle = "rgba(150,75,45,0.75)"; c.lineWidth = 3.5;
  c.beginPath(); c.arc(ox * 0.8, 8 + oy * 0.6, 5.5, PI * 0.1, PI * 0.9); c.stroke();
  if (d.kind === "curly") { c.fillStyle = "rgba(190,95,45,0.6)"; for (const [fx, fy] of [[-46, 8], [-37, 13], [-30, 7], [46, 8], [37, 13], [30, 7]]) { c.beginPath(); c.arc(fx + ox * 0.4, fy, 2.4, 0, PI * 2); c.fill(); } }
  c.strokeStyle = INK; c.lineWidth = 5;
  if (p.mouth === "smile") { c.beginPath(); c.arc(mx, 20 + my, 17, PI * 0.14, PI * 0.86); c.stroke(); }
  else if (p.mouth === "sad") { c.beginPath(); c.arc(mx, 50 + my, 15, PI * 1.2, PI * 1.8); c.stroke(); }
  else if (p.mouth === "o") { ell(mx, 34 + my, 8, 10, 0, "#7a1f33", 4); }
  else if (p.mouth === "cry") {
    c.beginPath(); c.moveTo(mx - 18, 50); c.quadraticCurveTo(mx - 17, 24, mx, 24); c.quadraticCurveTo(mx + 17, 24, mx + 18, 50); c.closePath();
    c.fillStyle = "#7a1f33"; c.fill(); c.lineWidth = 4; c.stroke();
    ell(mx, 45, 8, 4, 0, "#ff7b8a", 0);
  } else {
    const wd = p.mouth === "grin" ? 23 : 19, dp = p.mouth === "grin" ? 40 : 50;
    c.beginPath(); c.moveTo(mx - wd, 24 + my); c.lineTo(mx + wd, 24 + my);
    c.quadraticCurveTo(mx + wd - 2, dp + my, mx, dp + my); c.quadraticCurveTo(mx - wd + 2, dp + my, mx - wd, 24 + my); c.closePath();
    c.fillStyle = p.mouth === "grin" ? "#fff" : "#7a1f33"; c.fill(); c.lineWidth = 4; c.stroke();
    if (p.mouth === "grin") { c.beginPath(); c.moveTo(mx - wd + 3, 31 + my); c.lineTo(mx + wd - 3, 31 + my); c.lineWidth = 3; c.stroke(); }
    else ell(mx, dp - 6 + my, 9, 5, 0, "#ff7b8a", 0);
  }
}

function drawChar(id, p) {
  const d = CH[id], baby = d.kind === "baby", g = geo(id);
  const [sx, sy] = scl(id, p);
  const toLoc = (pt) => {
    const dx = pt[0] - p.x, dy = pt[1] - p.y, r = (-p.rot * PI) / 180;
    return [(dx * Math.cos(r) - dy * Math.sin(r)) / sx, (dx * Math.sin(r) + dy * Math.cos(r)) / sy];
  };
  const bz = (i) => (hash(Math.floor(T * 8) * 7.3 + i * 3.1 + d.ph * 11) - 0.5) * 2; // line boil
  c.save();
  c.translate(p.x, p.y); c.rotate((p.rot * PI) / 180); c.scale(sx, sy);
  c.lineJoin = "round"; c.lineCap = "round";
  const hy = g.head;

  // hair behind the head
  if (d.kind === "girl") {
    for (const sd of [-1, 1]) { blob(sd * 86 + bz(sd), hy + 8 + bz(sd + 5), 31, d.hair); blob(sd * 92 + bz(sd), hy - 2, 12, d.hairHi, 0); blob(sd * 66, hy - 12, 10, "#ffd23f", 4); }
  } else if (d.kind === "curly") {
    for (let i = 0; i < 7; i++) { const a = PI * (1.02 + (0.96 * i) / 6); blob(Math.cos(a) * 64 + bz(i), hy + Math.sin(a) * 64 + bz(i + 9), 30, d.hair); }
    for (const sd of [-1, 1]) blob(sd * 78 + bz(sd + 3), hy + 34 + bz(sd + 7), 26, d.hair);
  }

  // legs
  if (baby) {
    for (const sd of [-1, 1]) { ell(sd * 34, -8, 24, 16, sd * 0.35, d.pants); blob(sd * 54, -2, 12, d.skin); }
  } else {
    for (const sd of [-1, 1]) {
      const ph = p.ph + (sd > 0 ? PI : 0);
      const fx = sd * 22 + Math.sin(ph) * 20 * p.amp, fy = -Math.max(0, Math.cos(ph)) * 12 * p.amp - 6;
      limb(sd * 20, -66, fx, fy - 8, 19, d.pants, 0);
      if (d.girl) limb(fx, fy - 24, fx, fy - 9, 19, "#ffffff", 0);
      ell(fx + 5, fy, 21, 12, 0, d.shoe);
      c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.moveTo(fx - 12, fy + 6); c.lineTo(fx + 22, fy + 6); c.stroke();
    }
  }

  // body
  if (baby) {
    ell(0, -44, 47, 46, 0, vol(d.shirt, -47, 47), 6);
    for (const [bx, by] of [[0, -62], [0, -44], [0, -26]]) blob(bx, by, 4.5, "#fff", 0);
    for (const [sx2, sy2] of [[-24, -52], [22, -30], [-18, -18], [26, -60]]) { c.fillStyle = "rgba(255,255,255,0.55)"; c.beginPath(); c.arc(sx2, sy2, 4, 0, PI * 2); c.fill(); }
  } else if (d.kind === "girl") {
    c.beginPath(); c.moveTo(-36, -156); c.lineTo(36, -156); c.lineTo(66 + bz(1), -52); c.lineTo(-66 + bz(2), -52); c.closePath();
    c.fillStyle = vol(d.shirt, -66, 66); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.moveTo(-58, -74); c.lineTo(58, -74); c.strokeStyle = "#fff"; c.lineWidth = 7; c.stroke();
    c.strokeStyle = "rgba(160,30,90,0.35)"; c.lineWidth = 4; for (const fx of [-24, 2, 26]) { c.beginPath(); c.moveTo(fx * 0.6, -128); c.lineTo(fx * 1.5, -84); c.stroke(); }
    c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 4;
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, -156); c.lineTo(sd * 30, -158); c.lineTo(sd * 14, -134); c.closePath(); c.fill(); c.stroke(); }
    blob(0, -122, 5, "#ffd23f", 3);
  } else {
    if (d.skirt) {
      c.beginPath(); c.moveTo(-42, -96); c.lineTo(42, -96); c.lineTo(64 + bz(1), -50);
      for (let i = 0; i < 4; i++) c.quadraticCurveTo(48 - i * 32, -38, 32 - i * 32, -50);
      c.closePath(); c.fillStyle = vol(d.skirt, -64, 64); c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
      c.strokeStyle = "rgba(170,90,0,0.45)"; c.lineWidth = 4; for (const fx of [-30, 0, 30]) { c.beginPath(); c.moveTo(fx * 0.7, -84); c.lineTo(fx * 1.1, -54); c.stroke(); }
    } else {
      rrect(-46, -84, 92, 34, 12, vol(d.pants, -46, 46));
      // tzitzit: fringes at both hips
      for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) {
        const x0 = sd * 40 - sd * k * 5, sw = Math.sin(FT * 3.1 + k + sd) * 3 + Math.sin(p.ph + k) * 6 * p.amp;
        c.beginPath(); c.moveTo(x0, -78); c.quadraticCurveTo(x0 + sw * 0.4, -52, x0 + sw + sd * 2, -26 + (k % 2) * 5);
        c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#fffdf5"; c.lineWidth = 3.5; c.stroke();
      }
      for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(sd * 33 - 12, -84, 24, 12, 4); c.fillStyle = "#fffdf5"; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
    }
    rrect(-48, -158, 96, d.skirt ? 70 : 88, 26, vol(d.shirt, -48, 48));
    if (d.kind === "curly") {
      c.save(); c.beginPath(); c.roundRect(-45, -155, 90, 64, 24); c.clip();
      c.strokeStyle = "#fff"; c.lineWidth = 10;
      for (const y of [-132, -108]) { c.beginPath(); c.moveTo(-60, y); c.lineTo(60, y); c.stroke(); }
      c.restore();
    } else {
      // a rocket on the shirt
      c.save(); c.translate(0, -112); c.rotate(0.5);
      c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(12, -6, 9, 12); c.lineTo(-9, 12); c.quadraticCurveTo(-12, -6, 0, -20); c.closePath(); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
      blob(0, -3, 4, "#ff5c5c", 2.5);
      c.beginPath(); c.moveTo(-6, 12); c.lineTo(0, 24); c.lineTo(6, 12); c.closePath(); c.fillStyle = "#ffd23f"; c.fill(); c.stroke();
      c.restore();
    }
  }

  // arms: to a target point when given one, else by angle (0 = down, 180 = up)
  for (const sd of [-1, 1]) {
    const tg = sd < 0 ? p.tL : p.tR, shx = sd * g.shx, shy = g.shy;
    let ex, ey;
    if (tg) {
      [ex, ey] = toLoc(tg);
      const dx = ex - shx, dy = ey - shy, n = Math.hypot(dx, dy), m = g.arm * 2.1;
      if (n > m) { ex = shx + (dx / n) * m; ey = shy + (dy / n) * m; }
    } else {
      const a = ((sd < 0 ? p.aL : p.aR) * PI) / 180;
      ex = shx + sd * Math.sin(a) * g.arm; ey = shy + Math.cos(a) * g.arm;
    }
    const aw = baby ? 17 : 20;
    limb(shx, shy, ex, ey, aw, d.skin, sd * 9);
    limb(shx, shy, shx + (ex - shx) * 0.36, shy + (ey - shy) * 0.36, aw + 3, d.shirt, 0);
    blob(ex, ey, baby ? 12 : 14, d.skin);
  }

  // head
  c.save(); c.translate(0, hy);
  blob(-66, 4, 12, d.skin); blob(66, 4, 12, d.skin);
  const hg = c.createRadialGradient(-22, -28, 8, 0, 0, 74);
  hg.addColorStop(0, tone(d.skin, 1.18)); hg.addColorStop(0.62, d.skin); hg.addColorStop(1, tone(d.skin, 0.84));
  blob(0, 0, 68, hg, 6);
  c.fillStyle = d.hair; c.strokeStyle = INK; c.lineWidth = 6;
  if (d.kind === "boy") {
    c.beginPath(); c.moveTo(-70, -8); c.bezierCurveTo(-84, -108, 84, -108, 70, -8);
    c.lineTo(50 + bz(3), -36); c.lineTo(32, -20); c.lineTo(12 + bz(4), -42); c.lineTo(-8, -24); c.lineTo(-28 + bz(5), -42); c.lineTo(-48, -22); c.closePath();
    c.fill(); c.stroke();
    c.strokeStyle = d.hairHi; c.lineWidth = 5; c.beginPath(); c.moveTo(-44, -56); c.quadraticCurveTo(-30, -78, -6, -80); c.stroke();
    // kippah
    c.beginPath(); c.moveTo(-50, -62); c.bezierCurveTo(-44, -108, 44, -108, 50, -62); c.quadraticCurveTo(0, -50, -50, -62); c.closePath();
    c.fillStyle = "#1f3f9a"; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    c.save(); c.clip();
    c.strokeStyle = "#ffffff"; c.lineWidth = 5; c.beginPath(); c.moveTo(-50, -68); c.quadraticCurveTo(0, -56, 50, -68); c.stroke();
    c.strokeStyle = "#7fb2ff"; c.lineWidth = 4; c.beginPath();
    for (let i = 0; i <= 8; i++) { const zx = -44 + i * 11, zy = -76 - Math.sin((i / 8) * PI) * 5 + (i % 2 ? -5 : 5); i ? c.lineTo(zx, zy) : c.moveTo(zx, zy); }
    c.stroke();
    c.restore();
  } else if (d.kind === "girl") {
    c.beginPath(); c.moveTo(-70, -2); c.bezierCurveTo(-84, -108, 84, -108, 70, -2);
    c.quadraticCurveTo(58, -44, 10 + bz(3), -40); c.quadraticCurveTo(-46, -36, -70, -2); c.closePath();
    c.fill(); c.stroke();
    c.strokeStyle = d.hairHi; c.lineWidth = 5; c.beginPath(); c.moveTo(-46, -52); c.quadraticCurveTo(-24, -80, 14, -78); c.stroke();
  } else if (d.kind === "curly") {
    for (let i = 0; i < 5; i++) { const a = PI * (1.2 + (0.6 * i) / 4); blob(Math.cos(a) * 56 + bz(i + 2), Math.sin(a) * 56 + bz(i + 12), 22, d.hair); }
    for (let i = 0; i < 4; i++) { const a = PI * (1.25 + (0.5 * i) / 3); blob(Math.cos(a) * 60 - 4, Math.sin(a) * 60 - 5, 7, d.hairHi, 0); }
    // Roni's bow
    c.fillStyle = "#3ec6c0"; c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath(); c.moveTo(40, -60); c.lineTo(16, -80); c.lineTo(20, -46); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(40, -60); c.lineTo(66, -76); c.lineTo(62, -42); c.closePath(); c.fill(); c.stroke();
    blob(40, -60, 7, "#3ec6c0", 4);
  } else {
    c.lineWidth = 7; c.strokeStyle = d.hair;
    c.beginPath(); c.moveTo(-4, -66); c.bezierCurveTo(-18, -92, 14 + bz(1), -100, 12, -80); c.stroke();
    c.beginPath(); c.moveTo(4, -66); c.quadraticCurveTo(26, -84, 30 + bz(2), -70); c.stroke();
    // bow
    c.fillStyle = "#ff5c8a"; c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-36, -52); c.lineTo(-60, -70); c.lineTo(-58, -38); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-36, -52); c.lineTo(-18, -74); c.lineTo(-12, -46); c.closePath(); c.fill(); c.stroke();
    blob(-36, -53, 7, "#ff5c8a", 4);
  }
  drawFace(p, d);
  c.restore();
  c.restore();
}

const HC = {
  W: { b: "#fffdf5", w: "#e6e0d2" },
  B: { b: "#b06a32", w: "#8a4d20" },
  K: { b: "#4b4563", w: "#35304a" },
  S: { b: "#eceaf2", w: "#cfccdc", spk: "#55506a" },
  Gi: { b: "#f6993a", w: "#e07a1f", fluffy: true },
};
function drawHen(h) {
  if (!h || !h.vis) return;
  const d = HC[h.id], s = h.s || 1, sit = h.sit || 0, wk = h.walk || 0, ph = h.ph || 0, pk = h.peck || 0;
  c.save(); c.translate(h.x, h.y); c.rotate(((h.rot || 0) * PI) / 180); c.scale(s * (h.dir || 1), s * (h.sq || 1)); c.lineJoin = "round"; c.lineCap = "round";
  const by = -72 + 36 * sit - Math.abs(Math.sin(ph)) * 7 * wk + Math.sin(FT * 3 + h.x * 0.01) * 1.5;
  // legs
  if (sit < 0.9) for (const sd of [-1, 1]) {
    const a = ph + (sd > 0 ? PI : 0), fx = sd * 13 + Math.sin(a) * 20 * wk, fy = -Math.max(0, Math.cos(a)) * 14 * wk;
    for (const [lw, col] of [[10, INK], [5, "#f2a516"]]) {
      c.beginPath(); c.moveTo(sd * 10, by + 36); c.lineTo(fx, fy - 2); c.moveTo(fx - 9, fy); c.lineTo(fx + 16, fy); c.moveTo(fx, fy - 2); c.lineTo(fx + 12, fy - 9);
      c.strokeStyle = col; c.lineWidth = lw; c.stroke();
    }
    if (d.fluffy) blob(sd * 11, by + 44, 11, d.b, 4);
  }
  // tail
  const wag = Math.sin(FT * 5 + h.x * 0.02) * 0.08 + (h.flap || 0) * Math.sin(FT * 26) * 0.2;
  if (!h.held) for (let k = 0; k < 3; k++) ell(-52 - k * 7, by - 26 - k * 13, 13, 31, -0.95 + k * 0.28 + wag, k === 1 ? d.b : d.w, 4.5);
  // body
  if (d.fluffy) for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.3; blob(Math.cos(a) * 52, by + Math.sin(a) * 42, 17, d.b, 4.5); }
  ell(0, by, 58, 46, 0, d.b, d.fluffy ? 0 : 5.5);
  if (d.spk) { c.save(); c.beginPath(); c.ellipse(0, by, 55, 43, 0, 0, PI * 2); c.clip(); c.fillStyle = d.spk; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(-52 + hash(i + 1) * 104, by - 40 + hash(i + 31) * 80, 3 + hash(i + 60) * 3.5, 0, PI * 2); c.fill(); } c.restore(); }
  c.fillStyle = "rgba(255,255,255,0.22)"; c.beginPath(); c.ellipse(-8, by - 22, 30, 12, -0.2, 0, PI * 2); c.fill();
  // towel round the middle
  if (h.towel) { c.save(); c.globalAlpha = h.towel; c.beginPath(); c.roundRect(-66, by - 40, 122, 86, 30); c.fillStyle = "#fffdf5"; c.fill(); c.strokeStyle = INK; c.lineWidth = 5.5; c.stroke(); c.strokeStyle = "#35c2b4"; c.lineWidth = 8; c.beginPath(); c.moveTo(-58, by - 12); c.lineTo(48, by - 12); c.moveTo(-58, by + 6); c.lineTo(48, by + 6); c.stroke(); c.restore(); }
  else {
    // wing
    const fl = h.flap || 0, wr = -0.2 - fl * (0.7 + 0.7 * Math.sin(FT * 30 + h.x * 0.01));
    c.save(); c.translate(6, by - 14); c.rotate(wr); ell(-22, 12, 34, 21, 0.1, d.w, 4.5);
    c.strokeStyle = "rgba(51,38,77,0.45)"; c.lineWidth = 3; for (const q of [-36, -22, -8]) { c.beginPath(); c.arc(q, 14, 12, 0.2, PI - 0.2); c.stroke(); }
    c.restore();
  }
  // neck and head
  const bob = wk ? Math.sin(ph * 2) * 7 : 0, turn = h.turn || 0;
  const hx = 44 + 30 * pk + bob - 20 * turn, hy = by - 52 + 92 * pk * (1 - 0.3 * sit) - (h.neck || 0) * 16;
  c.beginPath(); c.moveTo(26, by - 20); c.quadraticCurveTo(40 + 10 * pk, by - 30 + 20 * pk, hx, hy); c.strokeStyle = INK; c.lineWidth = 37; c.stroke(); c.strokeStyle = d.b; c.lineWidth = 27; c.stroke();
  const hr = pk * 1.0;
  c.save(); c.translate(hx, hy); c.rotate(hr);
  const td = turn > 0.5 ? -1 : 1; c.scale(td, 1);
  if (!h.cap) for (const [qx, qy, qr] of [[-9, -24, 9], [3, -29, 10], [15, -23, 8]]) blob(qx, qy, qr, "#e8413a", 4);
  if (d.fluffy) for (const [qx, qy] of [[-16, -16], [-2, -22], [-22, -2]]) blob(qx, qy, 12, d.b, 4);
  blob(0, 0, 25, d.b, 5);
  if (d.spk) { c.fillStyle = d.spk; for (const [qx, qy] of [[-12, -8], [-6, 10], [-14, 6], [-2, -14]]) { c.beginPath(); c.arc(qx, qy, 2.6, 0, PI * 2); c.fill(); } }
  ell(17, 20, 7, 12, 0.1, "#e8413a", 3.5);
  const op = h.open ? 7 : 0;
  c.beginPath(); c.moveTo(19, -7); c.lineTo(47, 0 - op * 0.5); c.lineTo(20, 5); c.closePath(); c.fillStyle = "#ffb02e"; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  if (op) { c.beginPath(); c.moveTo(20, 6); c.lineTo(40, 9 + op); c.lineTo(19, 13); c.closePath(); c.fillStyle = "#f08a1a"; c.fill(); c.stroke(); }
  if (h.eyes === "shut") { c.beginPath(); c.arc(7, -6, 8, PI * 0.1, PI * 0.9); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
  else if (h.eyes === "happy") { c.beginPath(); c.arc(7, -2, 8, PI * 1.1, PI * 1.9); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); }
  else { blob(7, -6, h.eyes === "wide" ? 11 : 9, "#fff", 3); blob(9 + (h.lx || 0) * 3, -6 + (h.ly || 0) * 3, h.eyes === "wide" ? 4 : 4.6, INK, 0); if (h.eyes === "smug") { c.beginPath(); c.moveTo(-3, -13); c.lineTo(18, -11); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); } }
  if (h.cap) { c.beginPath(); c.moveTo(-27, -8); c.bezierCurveTo(-34, -52, 34, -52, 27, -8); c.quadraticCurveTo(0, -18, -27, -8); c.closePath(); c.fillStyle = "#ff8fc0"; c.fill(); c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke(); c.fillStyle = "#fff"; for (const [qx, qy] of [[-12, -26], [4, -34], [14, -20], [-2, -18]]) { c.beginPath(); c.arc(qx, qy, 3.4, 0, PI * 2); c.fill(); } }
  c.restore();
  c.restore();
}

function drawWagon(S, front) {
  const x = S.wx;
  c.lineJoin = "round"; c.lineCap = "round";
  if (!front) {
    shadow(x, G, 95);
    c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.moveTo(x + 75, G - 50); c.lineTo(S.handle[0], S.handle[1]); c.stroke();
    c.strokeStyle = "#ffd23f"; c.lineWidth = 7; c.stroke();
    rrect(x - 74, G - 92, 148, 40, 12, "#c73434");
    return;
  }
  rrect(x - 82, G - 70, 164, 46, 14, "#f04e4e");
  c.strokeStyle = "#ffd23f"; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 66, G - 47); c.lineTo(x + 66, G - 47); c.stroke();
  for (const sd of [-1, 1]) {
    const wxx = x + sd * 52, wy = G - 18, a = x / 20;
    blob(wxx, wy, 21, "#3d3355", 6); blob(wxx, wy, 9, "#ffd23f", 4);
    c.strokeStyle = "#ffd23f"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(wxx + Math.cos(a) * 9, wy + Math.sin(a) * 9); c.lineTo(wxx + Math.cos(a) * 18, wy + Math.sin(a) * 18); c.stroke();
  }
}

function drawBalloon(B) {
  const [ax, ay] = B.a, [bx, by] = B.b, col = B.col || "#ff3d4a";
  c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + (bx - ax) * 0.2 - 8, (ay + by) / 2 + 30, bx, by + 74);
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.moveTo(bx, by + 62); c.lineTo(bx - 10, by + 78); c.lineTo(bx + 10, by + 78); c.closePath();
  c.fillStyle = col; c.fill(); c.lineWidth = 5; c.stroke();
  ell(bx, by, 56, 66, 0, col, 6);
  c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 9;
  c.beginPath(); c.arc(bx, by, 40, PI * 1.08, PI * 1.38); c.stroke();
}

function drawButterfly(b) {
  if (!b) return;
  c.save(); c.translate(b.x, b.y); c.rotate(-0.25 * (1 - b.land));
  c.lineJoin = "round";
  for (const sd of [-1, 1]) {
    c.save(); c.scale(sd * (0.25 + 0.75 * b.flap), 1);
    ell(17, -9, 17, 14, -0.5, "#ffb300", 4);
    ell(13, 9, 11, 9, 0.5, "#ff7a1a", 4);
    c.restore();
  }
  ell(0, 0, 4, 13, 0, INK, 0);
  c.restore();
}

function shadow(x, y, w) {
  const h = clamp((G - y) / 260, 0, 1);
  if (h >= 1) return;
  c.fillStyle = "rgba(30,70,30," + 0.2 * (1 - h) + ")";
  c.beginPath(); c.ellipse(x, G + 4, w * (1 - h * 0.4), 13, 0, 0, PI * 2); c.fill();
}

function drawPenguin(x, yb, s, flap) {
  c.save(); c.translate(x, yb); c.scale(s, s); c.rotate((Math.sin(FT * 5 + x * 0.01) * 3 * PI) / 180);
  c.lineJoin = "round"; c.lineCap = "round";
  for (const sd of [-1, 1]) ell(sd * 26, -6, 22, 10, 0, "#ff9d1f", 4);
  for (const sd of [-1, 1]) ell(sd * 56, -92, 14, 40, sd * (0.3 + Math.sin(FT * 7) * 0.15 + flap * 0.9), "#3b3550", 5);
  ell(0, -96, 56, 92, 0, "#3b3550", 6); ell(0, -80, 38, 68, 0, "#fff", 0);
  for (const sd of [-1, 1]) { blob(sd * 20, -140, 11, "#fff", 3); blob(sd * 20, -140, 5, INK, 0); }
  c.beginPath(); c.moveTo(-14, -124); c.lineTo(14, -124); c.lineTo(0, -102); c.closePath();
  c.fillStyle = "#ff9d1f"; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.restore();
}

export { INK, PI, CH, clamp, sm, EZ, seg, mix, jmp, loc2w, angPt, headPt, lookVec, blink, limb, blob, ell, rrect, tone, vol, drawChar, drawHen, drawWagon, drawBalloon, drawButterfly, drawPenguin, shadow };
