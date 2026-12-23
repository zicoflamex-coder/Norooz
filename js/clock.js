// ساعت هم‌گام با سرور + شمارنده معکوس
import { fa, pad2 } from './i18n.js';

export const FALLBACK_UNLOCK_MS = Date.parse('2027-03-20T20:24:43Z'); // ۲۳:۵۴:۴۳ به وقت تهران
let offset = 0; // serverNow - clientNow
let unlockMs = FALLBACK_UNLOCK_MS;
export const syncClock = (serverNowIso, unlockIso) => {
  const s = Date.parse(serverNowIso); if (!Number.isNaN(s)) offset = s - Date.now();
  const u = Date.parse(unlockIso); if (!Number.isNaN(u)) unlockMs = u;
};
export const now = () => Date.now() + offset;
export const getUnlockMs = () => unlockMs;
export const isUnlocked = () => now() >= unlockMs;

const UNITS = [['days', 'روز'], ['hours', 'ساعت'], ['minutes', 'دقیقه'], ['seconds', 'ثانیه']];

export function mountCountdown(host, { onUnlock, compact = false } = {}) {
  host.classList.add('countdown'); host.classList.toggle('countdown--compact', compact);
  host.replaceChildren();
  const label = document.createElement('p'); label.className = 'sr-only';
  const cells = {};
  UNITS.forEach(([key, text]) => {
    const cell = document.createElement('div'); cell.className = 'cd-cell';
    const num = document.createElement('span'); num.className = 'cd-num'; num.setAttribute('aria-hidden', 'true');
    const lab = document.createElement('span'); lab.className = 'cd-lab'; lab.textContent = text;
    cell.append(num, lab); host.append(cell); cells[key] = num;
  });
  host.append(label);
  let last = {}, fired = false, lastMinute = -1;
  function tick() {
    const diff = Math.max(0, unlockMs - now());
    const v = { days: Math.floor(diff / 864e5), hours: Math.floor(diff % 864e5 / 36e5), minutes: Math.floor(diff % 36e5 / 6e4), seconds: Math.floor(diff % 6e4 / 1e3) };
    for (const k in v) if (last[k] !== v[k]) {
      cells[k].textContent = k === 'days' ? fa(v[k]) : pad2(v[k]);
      if (last[k] !== undefined) { cells[k].classList.remove('tick'); void cells[k].offsetWidth; cells[k].classList.add('tick'); }
      last[k] = v[k];
    }
    const min = Math.floor(diff / 6e4);
    if (min !== lastMinute) { lastMinute = min; label.textContent = `${fa(v.days)} روز و ${fa(v.hours)} ساعت و ${fa(v.minutes)} دقیقه تا لحظه تحویل سال`; }
    if (diff === 0 && !fired) { fired = true; stop(); onUnlock?.(); }
  }
  tick();
  const id = setInterval(tick, 250);
  const stop = () => clearInterval(id);
  return stop;
}
