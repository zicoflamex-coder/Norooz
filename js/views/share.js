import { h, toast, copyText } from '../ui.js';

export function shareBlock(url, title) {
  const text = `برای من در درخت آرزوهای نوروزی «${title}» یک نامه بنویس و بیاویز.`;
  const input = h('input', { class: 'link-input', type: 'text', readonly: true, value: url, dir: 'ltr', 'aria-label': 'پیوند درخت' });
  input.addEventListener('focus', () => input.select());
  const copyBtn = h('button', { class: 'btn btn--primary', type: 'button', text: 'کپی پیوند', onclick: async () => { toast((await copyText(url)) ? 'پیوند کپی شد.' : 'کپی خودکار انجام نشد؛ پیوند را دستی انتخاب کنید.', 'info'); } });
  const row = h('div', { class: 'share-row' }, input, copyBtn);
  const ext = h('div', { class: 'share-apps' });
  if (navigator.share) ext.append(h('button', { class: 'btn btn--ghost', type: 'button', text: 'اشتراک‌گذاری', onclick: () => navigator.share({ title: 'نوروز | درخت آرزوها', text, url }).catch(() => {}) }));
  ext.append(
    h('a', { class: 'btn btn--ghost', target: '_blank', rel: 'noopener noreferrer', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, text: 'تلگرام' }),
    h('a', { class: 'btn btn--ghost', target: '_blank', rel: 'noopener noreferrer', href: `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, text: 'واتس‌اپ' }));
  return h('div', { class: 'share' }, row, ext);
}
