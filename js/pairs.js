import * as R from "./rig.js";
import { Actor } from "./actors.js";
import { play } from "./sound.js";
import { t as T } from "./i18n.js";
const table = document.querySelector("#table"), say = document.querySelector("#pairs-say");
const KIDS = { ori: 1.35, adiel: 1, ella: 1.06, roni: 1.1 };
const FACES = ["ori", "adiel", "ella", "roni", "penguin", "hen", "balloon", "ginger"];
const NAME = { ori: "Ori", adiel: "Adiel", ella: "Ella", roni: "Roni", penguin: "Penguin", hen: "White hen", balloon: "Red balloon", ginger: "Fluffy hen" };
const LINE = { ori: "Two Oris. That is a lot of buttons.", adiel: "Two Adiels. Both of them are the bravest.", ella: "Two Ellas. Now there are two plans.", roni: "Two Ronis. Still very quiet.", penguin: "Two penguins. The fridge is getting full.", hen: "Two hens. That leaves three.", balloon: "Two red balloons. Both are Ori's.", ginger: "Two fluffy hens. Or one very fluffy hen." };
let size = 6, open = [], lock = false, left = 0, turns = 0;
function face(cv, k) {
  const c = cv.getContext("2d"); cv.width = 320; cv.height = 400; c.translate(160, 0); R.use(c, 1.2);
  if (KIDS[k]) { const a = new Actor(k, 0), s = 1.08 * KIDS[k]; c.translate(0, 372); c.scale(s, s); const p = a.pose(1.2, null); p.eyes = "open"; p.mouth = "smile"; p.lx = p.ly = 0; p.aL = 20; p.aR = k === "ori" ? 60 : 20; p.sq = 1; if (k === "adiel" || k === "ella") c.scale(0.98, 0.98); R.drawChar(k, p); }
  else if (k === "penguin") R.drawPenguin(0, 355, 1.55, 0);
  else if (k === "balloon") { c.translate(0, 170); c.scale(1.7, 1.7); R.drawBalloon({ a: [10, 122], b: [0, -10] }); }
  else R.drawHen({ id: k === "hen" ? "W" : "Gi", vis: true, x: -8, y: 320, s: 1.62, dir: 1, eyes: "open", neck: 0.4 });
}
function deal() {
  open = []; lock = false; turns = 0; left = size; table.innerHTML = "";
  const deck = FACES.slice(0, size).flatMap((k) => [k, k]); for (let i = deck.length; i--; ) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  deck.forEach((k, i) => {
    const b = document.createElement("button"); b.className = "card"; b.setAttribute("aria-label", T("Card {0}", i + 1));
    b.innerHTML = "<span><b>?</b><canvas></canvas></span>"; face(b.querySelector("canvas"), k);
    b.addEventListener("click", () => flip(b, k, i)); table.append(b);
  });
}
function flip(b, k, i) {
  if (lock || b.classList.contains("up")) return;
  b.classList.add("up"); b.setAttribute("aria-label", T(NAME[k])); play("pop2", 0.4); open.push([b, k, i]);
  if (open.length < 2) return;
  turns++; const [x, y] = open; open = [];
  if (x[1] === y[1]) { left--; setTimeout(() => { x[0].classList.add("done"); y[0].classList.add("done"); if (left) { play("giggle"); say.textContent = T(LINE[k]); } else { play("win"); say.textContent = T("All the pairs, in {0} turns. Adiel would like it known that he was helping.", turns); } }, 380); return; }
  lock = true; setTimeout(() => { for (const o of [x, y]) { o[0].classList.remove("up"); o[0].setAttribute("aria-label", T("Card {0}", o[2] + 1)); } lock = false; }, 1050);
}
document.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => { size = +b.dataset.n; document.querySelectorAll("[data-n]").forEach((x) => x.setAttribute("aria-pressed", x === b)); deal(); }));
document.querySelector("#deal").addEventListener("click", () => { play("whoosh", 0.4); say.textContent = T("Turn over two cards. If they match, they stay."); deal(); });
deal();
