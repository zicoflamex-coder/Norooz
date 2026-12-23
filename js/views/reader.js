import { errText, fmtDay, fmtUnlock } from '../i18n.js';
import { fa } from '../i18n.js';
import { h, modal, rosette } from '../ui.js';
import { mountCountdown, getUnlockMs } from '../clock.js';

export function openLocked(ctx) {
  const cd = h('div', { class: 'cd-host' });
  const seal = h('div', { class: 'sealed', 'aria-hidden': 'true' }, h('div', { class: 'sealed-paper' }), h('div', { class: 'wax' }, rosette('wax-rose')));
  const content = h('div', { class: 'modal-body locked' }, seal, h('h2', { id: 'locked-h', class: 'display', text: 'این نامه هنوز بسته است' }),
    h('p', { text: 'نامه‌ها در لحظه‌ی تحویل سال ۱۴۰۶ باز می‌شوند. تا آن لحظه متن آن‌ها در سرور قفل است و به هیچ مرورگری فرستاده نمی‌شود، حتی برای صاحب درخت.' }), cd,
    h('p', { class: 'unlock-date', text: fmtUnlock(getUnlockMs()) + ' به وقت تهران' }));
  let stop = null;
  const m = modal({ labelledBy: 'locked-h', content, onClose: () => stop?.() });
  stop = mountCountdown(cd, { compact: true, onUnlock: () => { m.close(); ctx.handleUnlock(); } });
}

export async function openReader(ctx, startId) {
  const body = h('div', { class: 'modal-body reader' }, h('h2', { id: 'reader-h', class: 'sr-only', text: 'خواندن نامه‌ها' }), h('p', { class: 'loading', role: 'status', text: 'در حال گشودن نامه‌ها…' }));
  const m = modal({ labelledBy: 'reader-h', cls: 'modal--wide', content: body });
  const load = async () => {
    body.replaceChildren(h('h2', { id: 'reader-h', class: 'sr-only', text: 'خواندن نامه‌ها' }), h('p', { class: 'loading', role: 'status', text: 'در حال گشودن نامه‌ها…' }));
    try { const list = await ctx.loadWishes(); list.length ? show(list) : empty(); }
    catch (ex) { body.replaceChildren(h('h2', { id: 'reader-h', class: 'sr-only', text: 'خطا' }), h('div', { class: 'state-inline', role: 'alert' }, h('p', { text: errText(ex) }), h('button', { class: 'btn btn--primary', type: 'button', text: 'تلاش دوباره', onclick: load }))); }
  };
  const empty = () => body.replaceChildren(h('h2', { id: 'reader-h', class: 'display', text: 'این درخت نامه‌ای نگرفت' }), h('p', { text: 'کسی نامه‌ای نیاویخت. شاید خودت بتوانی برای دوستانت نخستین نامه‌ی سال بعد را بنویسی.' }));
  function show(list) {
    let i = Math.max(0, list.findIndex(w => w.id === startId)); let first = true;
    const count = h('p', { class: 'reader-count', 'aria-live': 'polite' });
    const text = h('p', { class: 'letter-body' }), sign = h('p', { class: 'letter-sign' }), date = h('p', { class: 'letter-date' });
    const paper = h('div', { class: 'paper' }, h('div', { class: 'letter-border' }, h('div', { class: 'letter-orn', 'aria-hidden': 'true' }, rosette('letter-rose')), text, sign, date));
    const env = h('div', { class: 'envelope open' }, h('div', { class: 'env-back' }), paper, h('div', { class: 'flap' }), h('div', { class: 'env-front' }));
    const prev = h('button', { class: 'btn btn--ghost', type: 'button', text: 'نامه‌ی قبلی', onclick: () => go(i - 1, 'prev') });
    const next = h('button', { class: 'btn btn--ghost', type: 'button', text: 'نامه‌ی بعدی', onclick: () => go(i + 1, 'next') });
    function render(dir) {
      const w = list[i]; count.textContent = `نامه‌ی ${fa(i + 1)} از ${fa(list.length)}`;
      text.textContent = w.message; sign.textContent = w.is_anonymous || !w.sender_name ? 'از طرف یک دوست ناشناس' : `از طرف ${w.sender_name}`;
      date.textContent = fmtDay(Date.parse(w.created_at));
      prev.disabled = i === 0; next.disabled = i === list.length - 1;
      if (!first) { paper.classList.remove('swap-prev', 'swap-next'); void paper.offsetWidth; paper.classList.add('swap-' + dir); } first = false;
    }
    const go = (n, dir) => { if (n < 0 || n >= list.length) return; i = n; render(dir); };
    body.replaceChildren(h('h2', { id: 'reader-h', class: 'sr-only', text: 'خواندن نامه‌ها' }), count, env, h('div', { class: 'reader-nav' }, prev, next));
    render('next');
    m.el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(i + 1, 'next'); else if (e.key === 'ArrowRight') go(i - 1, 'prev'); });
    let x0 = null;
    env.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    env.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 55) dx > 0 ? go(i - 1, 'prev') : go(i + 1, 'next'); }, { passive: true });
    next.focus({ preventScroll: true });
  }
  load();
}
