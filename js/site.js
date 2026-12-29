import { hero, parade, button } from "./scenes.js";
import { portrait } from "./actors.js";
import { soundOn, setSound, play } from "./sound.js";
import { t, code } from "./i18n.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// menu + sound
const nav = $("#nav"), burger = $("#burger");
burger.addEventListener("click", () => { const o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
const snd = $("#sound"), paint = () => { snd.setAttribute("aria-pressed", soundOn()); snd.setAttribute("aria-label", t(soundOn() ? "Sound is on" : "Sound is off")); };
snd.addEventListener("click", () => { setSound(!soundOn()); paint(); play("pop2"); }); paint();

// the other languages: same page, same picture or list
const lang = $("#lang"); lang.addEventListener("click", (ev) => { const a = ev.target.closest("a"); if (a) a.hash = location.hash; });
document.addEventListener("pointerdown", (ev) => { if (!lang.contains(ev.target)) lang.open = false; });
lang.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && lang.open) { lang.open = false; $("summary", lang).focus(); } });

// drawings
if ($("#hero-stage")) hero($("#hero-stage"));
$$("canvas[data-cast]").forEach(portrait);
if ($("#parade")) parade($("#parade"));

// the button
const toast = $("#toast"); let tt;
if ($("#oops")) button($("#oops"), $("#oops-sign"), (m) => { toast.textContent = m; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("on"), 4600); });

// it is big over the opening picture and moves out of the way further down
const pad = $(".oops"), top = $("#hero-stage");
if (pad && top) new IntersectionObserver(([e]) => pad.classList.toggle("small", e.intersectionRatio < 0.55), { threshold: 0.55 }).observe(top);

// the player: links work without it, with it they open here
const dlg = $("#player");
if (dlg) {
  const EPS = JSON.parse($("#eps").textContent), box = $(".screen", dlg); let cur = -1;
  const show = (i) => {
    cur = (i + EPS.length) % EPS.length; const e = EPS[cur];
    box.innerHTML = ""; const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${e.id}?autoplay=1&rel=0&playsinline=1&hl=${code}&cc_lang_pref=${code}`; f.title = e.name;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin"; box.append(f);
    $("h2", dlg).textContent = e.name; $(".where", dlg).textContent = e.where; $("p.desc", dlg).textContent = e.desc;
    $(".next", dlg).textContent = t("Next: {0}", EPS[(cur + 1) % EPS.length].name);
    if (!dlg.open) dlg.showModal();
  };
  dlg.addEventListener("close", () => { box.innerHTML = ""; if (location.hash.startsWith("#s") || location.hash === "#theme") history.replaceState(null, "", location.pathname); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $(".close", dlg).addEventListener("click", () => dlg.close());
  $(".next", dlg).addEventListener("click", () => show(cur + 1));
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-ep]"); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); const i = EPS.findIndex((x) => x.key === a.dataset.ep); if (i >= 0) show(i);
  });
  $$("[data-surprise]").forEach((b) => b.addEventListener("click", () => { play("giggle"); let i; do i = 1 + Math.floor(Math.random() * (EPS.length - 1)); while (i === cur); show(i); }));
  const h = EPS.findIndex((x) => "#" + x.key === location.hash); if (h >= 0) show(h);
}

// season tabs
const tabs = $$("[data-season]");
if (tabs.length) {
  const pick = (s) => { tabs.forEach((b) => b.setAttribute("aria-pressed", b.dataset.season === s)); $$("section.season").forEach((x) => (x.hidden = s !== "all" && x.dataset.s !== s)); };
  tabs.forEach((b) => b.addEventListener("click", () => pick(b.dataset.season)));
}
