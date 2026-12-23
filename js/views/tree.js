import { api } from '../api.js';
import { errText, fa, fmtUnlock } from '../i18n.js';
import { h, modal, stateBox, rosette, treeUrl } from '../ui.js';
import { mountTree } from '../tree-art.js';
import { syncClock, mountCountdown, isUnlocked, getUnlockMs } from '../clock.js';
import { getToken, setToken } from '../store.js';
import { openWish } from './wish.js';
import { openLocked, openReader } from './reader.js';
import { openManage } from './owner.js';
import { shareBlock } from './share.js';
import { celebrate } from './celebrate.js';

export async function renderTree(app, slug) {
  const loading = h('div', { class: 'loading-view', role: 'status' }, h('div', { class: 'tree-stage tree-stage--big ghost' }, rosette('ghost-rose')), h('p', { text: 'در حال گشودن درخت…' }));
  const nav = app.nav; const alive = () => app.nav === nav; app.mount(loading);
  document.title = 'نوروز | درخت آرزوها';

  // کلید مدیریت از پیوند مدیریت (#owner=...) فقط در مرورگر ذخیره می‌شود
  const hm = /^#owner=([a-f0-9]{32,64})$/.exec(location.hash);
  if (hm) { setToken(slug, hm[1]); history.replaceState(null, '', `?t=${encodeURIComponent(slug)}`); }

  let tree, orn;
  try {
    tree = await api.getTree(slug);
    if (!alive()) return;
    if (!tree) return app.mount(h('div', {}, stateBox({ title: 'این درخت پیدا نشد', text: 'نشانی درخت اشتباه است یا درخت حذف شده است. از صاحب درخت پیوند را دوباره بخواه، یا خودت یک درخت بساز.', action: h('div', { class: 'cta-row' }, h('button', { class: 'btn btn--primary', type: 'button', text: 'ساختن درخت', onclick: () => app.openCreate() }), h('a', { class: 'btn btn--ghost', href: location.pathname, text: 'صفحه‌ی اصلی' })) })), () => {});
    syncClock(tree.server_now, tree.unlock_at);
    orn = tree.wish_count > 0 ? await api.getOrnaments(slug) : [];
    if (!alive()) return;
  } catch (ex) {
    if (!alive()) return;
    const retry = h('button', { class: 'btn btn--primary', type: 'button', text: 'تلاش دوباره', onclick: () => renderTree(app, slug) });
    return app.mount(h('div', {}, stateBox({ title: 'درخت باز نشد', text: errText(ex), action: retry })), () => {});
  }

  const ctx = { app, slug, tree, token: getToken(slug), wishes: null, unlockedHandled: false };
  const unlocked = () => isUnlocked() || tree.unlocked;
  const stage = h('div', { class: 'tree-stage tree-stage--big' });
  const countText = h('span', { class: 'chip-n' });
  const title = h('h1', { class: 'display tp-title' }), desc = h('p', { class: 'lead tp-desc' });
  const empty = h('p', { class: 'empty-note' });
  const bandHost = h('div', { class: 'count-frame' });
  const primary = h('button', { class: 'btn btn--primary btn--lg', type: 'button' });
  const shareBtn = h('button', { class: 'btn btn--ghost btn--lg', type: 'button', text: 'اشتراک‌گذاری', onclick: openShare });
  const actions = h('div', { class: 'cta-row' }, primary, shareBtn);
  if (ctx.token) actions.append(h('button', { class: 'btn btn--ghost btn--lg', type: 'button', text: 'مدیریت درخت', onclick: () => openManage(ctx) }));
  const root = h('section', { class: 'tree-page' },
    h('header', { class: 'tp-head' }, title, desc, h('ul', { class: 'chips' }, h('li', { class: 'chip' }, rosette('chip-rose'), countText), ctx.token ? h('li', { class: 'chip chip--owner', text: 'درخت توست' }) : null)),
    stage, empty, bandHost, actions);

  const art = mountTree(stage, { theme: tree.theme, interactive: true });
  let hidden = h('p', { class: 'hidden-note' }); stage.after(hidden);
  art.setOrnaments(orn.map(o => ({ id: o.id, kind: o.kind, size: o.size })));

  function paint() {
    title.textContent = tree.title; desc.textContent = tree.description || ''; desc.hidden = !tree.description;
    art.setTheme(tree.theme); document.title = `${tree.title} | نوروز`;
    countText.textContent = `${fa(tree.wish_count)} گوی آویخته`;
    hidden.textContent = art.hiddenCount ? `و ${fa(art.hiddenCount)} گوی دیگر که در خواندن نامه‌ها دیده می‌شوند.` : '';
    const u = unlocked(); art.setUnlocked(u);
    empty.textContent = tree.wish_count ? '' : (u ? 'کسی روی این درخت نامه‌ای نیاویخت.' : 'این درخت هنوز گویی ندارد. نخستین آرزو را تو بنویس.');
    empty.hidden = !!tree.wish_count;
    primary.textContent = u ? 'خواندن نامه‌ها' : 'آویختن آرزو';
    primary.onclick = u ? () => openReader(ctx) : () => openWish(ctx);
    primary.hidden = u && !tree.wish_count;
    bandHost.replaceChildren();
    if (u) bandHost.append(h('p', { class: 'count-title', text: 'تحویل سال ۱۴۰۶ فرا رسیده است' }), h('p', { class: 'unlock-date', text: 'نامه‌ها باز شده‌اند. روی هر گوی بزن تا نامه‌اش را بخوانی.' }));
    else {
      const cd = h('div', { class: 'cd-host' });
      bandHost.append(h('p', { class: 'count-title', text: 'نامه‌ها باز می‌شوند در' }), cd, h('p', { class: 'unlock-date', text: `${fmtUnlock(getUnlockMs())} به وقت تهران` }));
      stopCd?.(); stopCd = mountCountdown(cd, { onUnlock: ctx.handleUnlock });
    }
  }
  let stopCd = null;
  art.onSelect(id => (unlocked() ? openReader(ctx, id) : openLocked(ctx)));

  ctx.loadWishes = async () => { if (!ctx.wishes) ctx.wishes = await api.getWishes(slug); return ctx.wishes; };
  ctx.onSent = res => {
    tree.wish_count = res.wish_count; art.add({ id: res.id, kind: res.kind, size: res.size }, { animate: true }); paint();
    countText.classList.remove('bump'); void countText.offsetWidth; countText.classList.add('bump');
  };
  ctx.onTreeUpdated = p => { Object.assign(tree, { title: p.title, description: p.description || null, theme: p.theme }); paint(); };
  ctx.handleUnlock = async () => {
    if (ctx.unlockedHandled) return;
    try { const t = await api.getTree(slug); if (!alive()) return; syncClock(t.server_now, t.unlock_at); Object.assign(tree, t); } catch { /* clock-based fallback */ }
    if (!unlocked()) return paint(); // ساعت دستگاه جلوتر بود؛ شمارنده با ساعت سرور دوباره ساخته می‌شود
    ctx.unlockedHandled = true; ctx.wishes = null; paint(); art.celebrate();
    celebrate({ onRead: () => openReader(ctx) });
  };
  function openShare() {
    const content = h('div', { class: 'modal-body' }, h('h2', { id: 'share-h', class: 'display', text: 'دوستانت را دعوت کن' }), h('p', { class: 'sub', text: 'پیوند این درخت را بفرست تا هر کس نامه‌ای بیاویزد.' }), shareBlock(treeUrl(slug), tree.title));
    modal({ labelledBy: 'share-h', content });
  }
  paint();
  app.mount(root, () => { stopCd?.(); art.destroy(); });
}
