import { h, modal, rosette } from '../ui.js';
import { burst } from '../particles.js';

export function celebrate({ onRead }) {
  const canvas = h('canvas', { class: 'reveal-canvas', 'aria-hidden': 'true' });
  const content = h('div', { class: 'reveal-core' }, canvas,
    h('div', { class: 'reveal-rings', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), rosette('reveal-rose')),
    h('h2', { id: 'reveal-h', class: 'display reveal-title', text: 'تحویل سال ۱۴۰۶ فرا رسید' }),
    h('p', { class: 'reveal-sub', text: 'سال نو مبارک. گوی‌ها باز شدند و نامه‌ها آماده‌ی خواندن‌اند.' }),
    h('button', { class: 'btn btn--primary btn--lg', type: 'button', text: 'خواندن نامه‌ها', onclick: () => { m.close(); onRead?.(); } }));
  const m = modal({ labelledBy: 'reveal-h', cls: 'reveal', content });
  content.querySelector('.btn').focus();
  requestAnimationFrame(() => burst(canvas));
  setTimeout(() => burst(canvas, { x: innerWidth * .25, y: innerHeight * .6, n: 90 }), 900);
  setTimeout(() => burst(canvas, { x: innerWidth * .75, y: innerHeight * .6, n: 90 }), 1500);
  return m;
}
