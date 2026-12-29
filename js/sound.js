// Short sounds, only ever played after a tap. The on/off choice is the one thing the site remembers.
const cache = {};
let on = true;
try { on = localStorage.getItem("oops-sound") !== "off"; } catch {}
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem("oops-sound", v ? "on" : "off"); } catch {} }
export function play(name, vol = 0.6) {
  if (!on) return;
  const a = (cache[name] ||= new Audio(new URL(`../assets/sounds/${name}.mp3`, import.meta.url)));
  a.currentTime = 0; a.volume = vol;
  a.play().catch(() => {});
}
