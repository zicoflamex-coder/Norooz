import { h, rosette } from '../ui.js';
import { fa, fmtUnlock } from '../i18n.js';
import { mountTree, DEMO_ORNAMENTS } from '../tree-art.js';
import { mountCountdown, getUnlockMs, isUnlocked } from '../clock.js';
import { configured } from '../api.js';

export function renderHome(app) {
  const stage = h('div', { class: 'tree-stage tree-stage--hero' });
  const cd = h('div', { class: 'cd-host' });
  const band = h('div', { class: 'count-frame' }, h('p', { class: 'count-title', text: 'تا لحظه‌ی تحویل سال ۱۴۰۶' }), cd,
    h('p', { class: 'unlock-date', text: `${fmtUnlock(getUnlockMs())} به وقت تهران` }));
  const unlockedMsg = () => band.replaceChildren(h('p', { class: 'count-title', text: 'تحویل سال ۱۴۰۶ فرا رسیده است' }), h('p', { class: 'unlock-date', text: 'نامه‌های همه‌ی درخت‌ها باز شده‌اند. درخت دوستت را با پیوندش باز کن.' }));
  const how = (n, t, d) => h('li', { class: 'how-step' }, h('span', { class: 'how-n', 'aria-hidden': 'true' }, rosette('how-rose'), h('b', { text: fa(n) })), h('h3', { text: t }), h('p', { text: d }));
  const root = h('div', { class: 'home' },
    !configured ? h('p', { class: 'notice', role: 'status', text: 'پایگاه داده هنوز به این نسخه وصل نشده است؛ ساخت درخت و ارسال نامه تا تنظیم Supabase (راهنمای README) کار نمی‌کند.' }) : null,
    h('section', { class: 'hero' },
      h('h1', { class: 'display hero-title', text: 'نوروز، درخت آرزوها' }),
      h('p', { class: 'lead', text: 'درخت خودت را بساز، پیوندش را برای دوستانت بفرست و بگذار نامه‌هایشان مثل گوی‌های زرین روی شاخه‌ها بنشینند. نامه‌ها در لحظه‌ی تحویل سال باز می‌شوند، نه یک ثانیه زودتر.' }),
      stage, band,
      h('div', { class: 'cta-row' }, h('button', { class: 'btn btn--primary btn--lg', type: 'button', text: 'ساختن درخت من', onclick: () => app.openCreate() }), h('a', { class: 'btn btn--ghost btn--lg', href: '#how', text: 'چطور کار می‌کند؟' }))),
    h('section', { id: 'how', class: 'how' }, h('h2', { class: 'display', text: 'سه گام تا تحویل سال' }),
      h('ol', { class: 'how-list' }, how(1, 'درخت بساز', 'یک نام، یک نشانی دلخواه و یک طرح انتخاب کن.'), how(2, 'پیوند را بفرست', 'دوستانت با نام خودشان یا ناشناس نامه‌ای می‌نویسند و آن را به شاخه‌ها می‌آویزند.'), how(3, 'در نوروز بخوان', 'در لحظه‌ی تحویل سال، گوی‌ها باز می‌شوند و نامه‌ها یک‌به‌یک خوانده می‌شوند.'))),
    h('section', { class: 'vault' }, rosette('vault-rose'), h('div', {}, h('h2', { text: 'نامه‌ها قفل‌اند، نه پنهان‌شده در ظاهر' }),
      h('p', { text: 'متن نامه‌ها پیش از لحظه‌ی تحویل سال هرگز به مرورگر فرستاده نمی‌شود؛ نه برای مهمان‌ها و نه برای صاحب درخت. قفل در سرور و پایگاه داده اعمال می‌شود، نه با جاوااسکریپت.' }))));
  const art = mountTree(stage, { theme: 'persepolis', interactive: false });
  art.setOrnaments(DEMO_ORNAMENTS); art.setUnlocked(isUnlocked());
  let stopCd = null;
  if (isUnlocked()) unlockedMsg(); else stopCd = mountCountdown(cd, { onUnlock: () => { unlockedMsg(); art.celebrate(); } });
  document.title = 'نوروز | درخت آرزوها';
  app.mount(root, () => { stopCd?.(); art.destroy(); });
}
