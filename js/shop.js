// Pictures on a product page, and the wish list. The list lives on this device; a sent list travels in the link itself.
import { play } from "./sound.js";
import { t as T } from "./i18n.js";
const $ = (s) => document.querySelector(s), KEY = "oops-wish", NAMES = JSON.parse($("#items").textContent);
const clean = (a) => [...new Set(a)].filter((k) => Object.hasOwn(NAMES, k));
let list = []; try { list = clean(JSON.parse(localStorage.getItem(KEY)) || []); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };

const pic = $("#pic"), tabs = [...document.querySelectorAll("[data-pic]")];
tabs.forEach((b) => b.addEventListener("click", () => {
  pic.src = b.querySelector("img").src; pic.alt = b.getAttribute("aria-label").replace(/^\S+ \d+: /, "");
  tabs.forEach((x) => x.setAttribute("aria-pressed", x === b)); play("pop2");
}));

const wish = $("[data-wish]");
if (wish) {
  const k = wish.dataset.wish, paint = () => { const on = list.includes(k); wish.setAttribute("aria-pressed", on); wish.textContent = T(on ? "It is on your list" : "Put it on my wish list"); };
  wish.addEventListener("click", () => { const on = list.includes(k); list = on ? list.filter((x) => x !== k) : [...list, k]; save(); paint(); play(on ? "cork" : "win"); });
  paint();
}

const row = (k, mine) => {
  const li = document.createElement("li"), a = document.createElement("a"), i = new Image(), s = document.createElement("span");
  a.href = `shop-${k}.html`; i.src = new URL(`../assets/shop/${k}-1.webp`, import.meta.url); i.alt = ""; s.textContent = NAMES[k]; a.append(i, s); li.append(a);
  if (mine) { const x = document.createElement("button"); x.textContent = T("Take it off"); x.setAttribute("aria-label", T("Take it off: {0}", NAMES[k])); x.addEventListener("click", () => { list = list.filter((q) => q !== k); save(); draw(); play("cork"); }); li.append(x); }
  return li;
};
const ul = $("#wl");
function draw() {
  const n = list.length;
  ul.replaceChildren(...list.map((k) => row(k, true))); $("#wl-do").hidden = !n;
  $("#wl-say").textContent = !n ? T("Nothing on it yet. Ori has put four balloons on hers.") : n === 1 ? T("One thing. Very sensible.") : n < 6 ? T("{0} things. Quite reasonable.", n) : T("{0} things. Oh dear.", n);
}
if (ul) {
  draw();
  const got = clean((location.hash.match(/^#list=([a-z,]+)$/) || ["", ""])[1].split(","));
  if (got.length) { $("#gift .wl").replaceChildren(...got.map((k) => row(k, false))); $("#gift").hidden = false; }
  $("#wl-send").addEventListener("click", async () => {
    const url = new URL("shop.html", location.href); url.hash = "list=" + list.join(",");
    const title = T("My Oops, Ori! wish list"), text = T("I would like: {0}. Please.", list.map((k) => NAMES[k]).join(", "));
    if (navigator.share) { try { await navigator.share({ title, text, url: url.href }); } catch {} return; }
    location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text + "\n\n" + url.href)}`;
  });
}
