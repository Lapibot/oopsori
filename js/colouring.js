import { play } from "./sound.js";
const cv = document.querySelector("#paint"), cx = cv.getContext("2d"), W = cv.width, H = cv.height;
const paint = document.createElement("canvas"); paint.width = W; paint.height = H;
const px = paint.getContext("2d", { willReadFrequently: true }), art = new Image();
let wall = null, fat = null, colour = "#ff3d4a", tool = "fill", undo = [], page = "", used = false;
const $$ = (s) => [...document.querySelectorAll(s)];
const show = () => { cx.globalCompositeOperation = "source-over"; cx.drawImage(paint, 0, 0); if (art.complete && art.naturalWidth) { cx.globalCompositeOperation = "multiply"; cx.drawImage(art, 0, 0, W, H); } };
const blank = () => { px.fillStyle = "#fff"; px.fillRect(0, 0, W, H); };
const keep = () => { undo.push(px.getImageData(0, 0, W, H)); if (undo.length > 8) undo.shift(); used = true; };

function open(k) {
  page = k; undo = []; used = false; wall = fat = null; blank();
  $$("[data-page]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.page === k));
  art.onload = () => {
    const t = document.createElement("canvas"); t.width = W; t.height = H; const c = t.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.drawImage(art, 0, 0, W, H);
    const d = c.getImageData(0, 0, W, H).data; wall = new Uint8Array(W * H); for (let i = 0; i < wall.length; i++) wall[i] = d[i * 4] < 150 ? 1 : 0;
    // the same lines, a little thicker: closes the tiny gaps in a hand-drawn line so the sky does not end up in Ori's face
    fat = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wall[y * W + x]) for (let b = Math.max(0, y - 2); b <= Math.min(H - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(W - 1, x + 2); a++) fat[b * W + a] = 1;
    show();
  };
  art.src = new URL(`../assets/colouring/${k}.png`, import.meta.url); history.replaceState(null, "", "#" + k);
}
// fill everything the tapped space can reach without crossing a line, then creep a little under the line
function fill(x, y) {
  if (!wall) return;
  if (wall[y * W + x]) { let hit = 0; for (let r = 1; r < 9 && !hit; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !wall[Y * W + X]) { x = X; y = Y; hit = 1; break; } } if (!hit) return; }
  keep();
  let from = y * W + x, stop = fat;
  if (fat[from]) { stop = wall; for (let r = 1; r < 5 && stop === wall; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !fat[Y * W + X]) { from = Y * W + X; stop = fat; break; } } }
  const mark = new Uint8Array(W * H), st = [from]; mark[from] = 1;
  while (st.length) {
    const i = st.pop(), X = i % W;
    for (const j of [X > 0 ? i - 1 : -1, X < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < mark.length && !mark[j] && !stop[j]) { mark[j] = 1; st.push(j); }
  }
  if (stop === fat) for (let r = 0; r < 4; r++) { const edge = []; for (let i = 0; i < mark.length; i++) if (!mark[i] && !wall[i]) { const X = i % W; if ((X > 0 && mark[i - 1]) || (X < W - 1 && mark[i + 1]) || mark[i - W] || mark[i + W]) edge.push(i); } for (const i of edge) mark[i] = 1; }
  const im = px.getImageData(0, 0, W, H), d = new Uint32Array(im.data.buffer), n = parseInt(colour.slice(1), 16), v = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
  for (let y1 = 0; y1 < H; y1++) for (let x1 = 0; x1 < W; x1++) { const i = y1 * W + x1; if (mark[i] || (wall[i] && ((x1 > 1 && (mark[i - 1] || mark[i - 2])) || (x1 < W - 2 && (mark[i + 1] || mark[i + 2])) || (y1 > 1 && (mark[i - W] || mark[i - 2 * W])) || (y1 < H - 2 && (mark[i + W] || mark[i + 2 * W]))))) d[i] = v; }
  px.putImageData(im, 0, 0); show(); play("pop2", 0.4);
}
const at = (e) => { const b = cv.getBoundingClientRect(); return [Math.min(W - 1, Math.max(0, Math.floor((e.clientX - b.left) * W / b.width))), Math.min(H - 1, Math.max(0, Math.floor((e.clientY - b.top) * H / b.height)))]; };
let last = null;
const dab = (p) => { px.strokeStyle = colour; px.lineWidth = 46; px.lineCap = px.lineJoin = "round"; px.beginPath(); px.moveTo(...last); px.lineTo(p[0] + 0.1, p[1]); px.stroke(); last = p; show(); };
cv.addEventListener("pointerdown", (e) => { const p = at(e); if (tool === "fill") return fill(...p); cv.setPointerCapture(e.pointerId); keep(); last = p; dab(p); });
cv.addEventListener("pointermove", (e) => { if (last) dab(at(e)); });
for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => (last = null));

$$(".sw").forEach((b) => b.addEventListener("click", () => { colour = b.dataset.c; $$(".sw").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
$$("[data-tool]").forEach((b) => b.addEventListener("click", () => { tool = b.dataset.tool; $$("[data-tool]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
$$("[data-page]").forEach((b) => b.addEventListener("click", () => { open(b.dataset.page); document.querySelector(".easel").scrollIntoView({ block: "center" }); }));
const act = {
  undo() { const u = undo.pop(); if (u) { px.putImageData(u, 0, 0); show(); play("boing", 0.4); } },
  clear() { if (used) keep(); blank(); show(); play("whoosh", 0.4); },
  save() { cv.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `oops-ori-${page}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); },
  print() { document.querySelector("#print")?.remove(); const i = new Image(); i.id = "print"; i.alt = ""; i.hidden = true; i.onload = () => { i.hidden = false; window.print(); i.hidden = true; }; i.src = cv.toDataURL("image/png"); document.body.append(i); },
};
$$("[data-do]").forEach((b) => b.addEventListener("click", () => act[b.dataset.do]()));
const first = location.hash.slice(1); open($$("[data-page]").some((b) => b.dataset.page === first) ? first : "dragon");
