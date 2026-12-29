import * as R from "./rig.js";
import { Actor, mount, bubble, calm } from "./actors.js";
import { play } from "./sound.js";
import { t as T, he } from "./i18n.js";
const COLS = ["#ffd23f", "#3b82f6", "#34b36b", "#b79cf2", "#ff7eb0", "#3ec6c0", "#ff8a2b"], GOAL = 20;
const say = document.querySelector("#count"), won = document.querySelector("#won");
const ori = new Actor("ori", 0), bs = [], bits = []; let n = 0, reds = 0, next = 0, over = false, started = 0;
const words = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const HEB = ["אחד", "שניים", "שלושה", "ארבעה", "חמישה", "שישה", "שבעה", "שמונה", "תשעה", "עשרה", "אחד עשר", "שנים עשר", "שלושה עשר", "ארבעה עשר", "חמישה עשר", "שישה עשר", "שבעה עשר", "שמונה עשר", "תשעה עשר", "עשרים"];
let redNext = 5, oops = -99, oopsLine = "";
// a few are already on their way up, so nobody has to wait
const starters = (W) => [0.3, 0.55, 0.8].forEach((f, i) => bs.push({ x: W * f, y: -60 - ((i * 2) % 3) * 90, v: 100 + i * 12, col: COLS[i * 2], red: false, s: i * 2 }));
mount(document.querySelector("#pop"), {
  view: (w, h) => { const u = Math.min(1, Math.max(0.62, w / 1100)); return { u, ox: 0, oy: h - 46 * u }; },
  frame: (t, dt, S) => {
    const c = S.ctx, W = S.w / S.u, top = -S.oy / S.u; if (!started) { started = t; starters(W); }
    const g = c.createLinearGradient(0, top, 0, 0); g.addColorStop(0, "#5fbdf2"); g.addColorStop(1, "#d9f4ff"); c.fillStyle = g; c.fillRect(0, top, W, -top + 80);
    c.fillStyle = "#7fce5c"; c.strokeStyle = R.INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-20, -54); c.bezierCurveTo(W * 0.3, -96, W * 0.6, -30, W + 20, -66); c.lineTo(W + 20, 90); c.lineTo(-20, 90); c.closePath(); c.fill(); c.stroke();
    ori.x = W < 700 ? 110 : W * 0.12; R.shadow(ori.x, 0, 56); ori.draw(t, bs[0] ? [bs[0].x, bs[0].y] : S.ptr);
    if (t - oops < 1.8) bubble(c, ori.x + (W < 700 ? 50 : 0), -180, oopsLine, Math.max(28, 18 / S.u), 1);
    if (!over && t > next && bs.length < 9) {
      const red = redNext-- <= 0; if (red) redNext = 5 + Math.floor(Math.random() * 3);
      bs.push({ x: 90 + Math.random() * (W - 180), y: 150, v: (95 + Math.random() * 60 + n * 3) * (calm.matches ? 0.6 : 1), col: red ? "#ff3d4a" : COLS[Math.floor(Math.random() * COLS.length)], red, s: Math.random() * 6 }); next = t + 0.75 - n * 0.012;
    }
    for (let i = bs.length; i--; ) { const b = bs[i]; b.y -= b.v * dt; const x = (b.px = b.x + (calm.matches ? 0 : Math.sin(t * 1.5 + b.s) * 22)); R.drawBalloon({ a: [x + 7, b.y + 190], b: [x, b.y], col: b.col }); if (b.y < top - 260) bs.splice(i, 1); }
    for (let i = bits.length; i--; ) { const b = bits[i], k = (t - b.t) / 0.35; if (k > 1) { bits.splice(i, 1); continue; } c.strokeStyle = b.col; c.lineWidth = 10; c.lineCap = "round"; for (let j = 0; j < 9; j++) { const a = (j / 9) * 6.283, r = 40 + k * 80, q = r + 26 * (1 - k); c.beginPath(); c.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); c.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); c.stroke(); } }
  },
  hot: (p) => bs.some((b) => Math.hypot(p[0] - b.px, p[1] - b.y) < 74),
  tap: (p, t) => {
    if (over) return; const i = bs.findLastIndex((b) => Math.hypot(p[0] - b.px, p[1] - b.y) < 84);
    if (i < 0) { if (ori.hit(p)) ori.poke(t); return; }
    const [b] = bs.splice(i, 1); bits.push({ x: b.px, y: b.y, col: b.col, t });
    if (b.red) { play("cork"); reds++; oops = t; oopsLine = T(["Oops!", "Mine!", "Oops!"][reds % 3]); say.textContent = T("That was Ori's. She has another one."); return; }
    play(n % 2 ? "pop" : "pop2"); n++; say.textContent = he ? HEB[n - 1] + "!" : words[n - 1][0].toUpperCase() + words[n - 1].slice(1) + "!";
    if (n >= GOAL) { over = true; play("win"); ori.pokeT = t; won.querySelector("p").textContent = he ? (reds ? `עשרים בלונים! ועוד ${HEB[Math.min(reds, 20) - 1]} של אורי.` : "עשרים בלונים! ואף לא אחד אדום.") : reds ? `Twenty balloons! And ${reds === 1 ? "one" : words[Math.min(reds, 20) - 1]} of Ori's.` : "Twenty balloons! And you did not pop a single red one."; setTimeout(() => { won.hidden = false; won.querySelector("button").focus(); }, 700); }
  },
});
won.querySelector("button").addEventListener("click", () => { n = reds = 0; over = false; bs.length = 0; started = 0; redNext = 5; won.hidden = true; say.textContent = T("Pop 20 balloons. Not the red one."); });
