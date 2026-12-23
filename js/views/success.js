import { h, copyText, toast, treeUrl } from '../ui.js';
import { mountTree } from '../tree-art.js';
import { shareBlock } from './share.js';

export function renderSuccess(app, r) {
  const stage = h('div', { class: 'tree-stage tree-stage--mid' });
  const tokenInput = h('input', { class: 'link-input', type: 'password', readonly: true, value: r.token, dir: 'ltr', 'aria-label': 'کلید مدیریت درخت' });
  const ownerLink = `${treeUrl(r.slug)}#owner=${r.token}`;
  const show = h('button', { class: 'btn btn--ghost', type: 'button', text: 'نمایش', onclick: e => { const p = tokenInput.type === 'password'; tokenInput.type = p ? 'text' : 'password'; e.currentTarget.textContent = p ? 'پنهان' : 'نمایش'; } });
  const copyOwner = h('button', { class: 'btn btn--ghost', type: 'button', text: 'کپی پیوند مدیریت', onclick: async () => toast((await copyText(ownerLink)) ? 'پیوند مدیریت کپی شد؛ جای امنی نگهش دار.' : 'کپی انجام نشد.') });
  const root = h('section', { class: 'success' },
    h('h1', { class: 'display', text: 'درخت تو آماده است' }),
    h('p', { class: 'lead', text: `«${r.title}» ساخته شد. حالا پیوندش را برای دوستانت بفرست.` }),
    stage,
    h('div', { class: 'panel' }, h('h2', { text: 'پیوند اشتراک‌گذاری' }), shareBlock(r.url, r.title),
      h('ol', { class: 'steps-list' }, h('li', { text: 'پیوند را در گروه یا گفتگوی دوستانت بفرست.' }), h('li', { text: 'هر کس می‌تواند با نام خودش یا ناشناس نامه‌ای بیاویزد.' }), h('li', { text: 'در لحظه‌ی تحویل سال ۱۴۰۶ همه‌ی نامه‌ها یک‌جا باز می‌شوند.' }))),
    h('div', { class: 'panel panel--warn' }, h('h2', { text: 'کلید مدیریت تو' }),
      h('p', { text: 'این کلید فقط یک بار اینجا نشان داده می‌شود و در همین مرورگر هم ذخیره شد. با آن می‌توانی نام و توضیح درخت را عوض کنی یا درخت را حذف کنی. آن را با کسی در میان نگذار.' }),
      h('div', { class: 'share-row' }, tokenInput, show), h('div', { class: 'share-apps' }, copyOwner)),
    h('div', { class: 'cta-row' }, h('button', { class: 'btn btn--primary', type: 'button', text: 'رفتن به درخت من', onclick: () => app.go(`?t=${r.slug}`) })));
  const art = mountTree(stage, { theme: r.theme, interactive: false });
  const delays = [500, 1300, 2100]; delays.forEach((d, i) => setTimeout(() => art.add({ id: 's' + i, kind: [0, 1, 4][i], size: i % 3 }, { animate: true }), d));
  document.title = 'درخت تو آماده است | نوروز';
  history.replaceState(null, '', `?t=${r.slug}`);
  app.mount(root, () => art.destroy());
}
