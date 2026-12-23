import { api } from '../api.js';
import { errText } from '../i18n.js';
import { h, modal, toast, copyText, treeUrl } from '../ui.js';
import { field, themeRadios, themeValue, bindCounter } from './forms.js';
import { clearToken } from '../store.js';

export function openManage(ctx) {
  const t = ctx.tree;
  const title = h('input', { id: 'm-title', type: 'text', maxlength: '50', required: true, value: t.title });
  const desc = h('textarea', { id: 'm-desc', rows: '2', maxlength: '140' }); desc.value = t.description || '';
  const count = h('span', { class: 'counter' });
  const err = h('p', { class: 'form-error', role: 'alert' });
  const save = h('button', { class: 'btn btn--primary', type: 'submit', text: 'ذخیره‌ی تغییرها' });
  const form = h('form', { class: 'form', novalidate: true }, field({ id: 'm-title', label: 'نام نمایشی', control: title }), field({ id: 'm-desc', label: 'توضیح کوتاه', optional: true, control: desc }),
    h('div', { class: 'counter-row' }, count), h('fieldset', { class: 'fieldset' }, h('legend', { text: 'طرح درخت' }), themeRadios('mtheme', t.theme)), err, save);
  bindCounter(desc, count, 140);
  const del = h('button', { class: 'btn btn--danger', type: 'button', text: 'حذف درخت…' });
  const danger = h('div', { class: 'panel panel--danger' }, h('h3', { text: 'حذف درخت' }), h('p', { text: 'درخت و همه‌ی نامه‌هایش برای همیشه پاک می‌شوند و بازگشتی ندارد.' }), del);
  const body = h('div', { class: 'modal-body' }, h('h2', { id: 'manage-h', class: 'display', text: 'مدیریت درخت' }), form,
    h('div', { class: 'share-apps' }, h('button', { class: 'btn btn--ghost', type: 'button', text: 'کپی پیوند مدیریت', onclick: async () => toast((await copyText(`${treeUrl(ctx.slug)}#owner=${ctx.token}`)) ? 'پیوند مدیریت کپی شد؛ آن را محرمانه نگه دار.' : 'کپی انجام نشد.') })), danger);
  const m = modal({ labelledBy: 'manage-h', content: body });

  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    if ([...title.value.trim()].length < 2) { err.textContent = 'نام نمایشی باید دست‌کم ۲ نویسه باشد.'; return; }
    save.disabled = true;
    try {
      const patch = { title: title.value.trim(), description: desc.value.trim(), theme: themeValue(form, 'mtheme') };
      const ok = await api.ownerUpdate(ctx.slug, ctx.token, patch);
      if (!ok) { err.textContent = 'کلید مدیریت این مرورگر معتبر نیست.'; save.disabled = false; return; }
      m.close(); ctx.onTreeUpdated(patch); toast('تغییرها ذخیره شد.');
    } catch (ex) { err.textContent = errText(ex); save.disabled = false; }
  });
  del.addEventListener('click', () => {
    const yes = h('button', { class: 'btn btn--danger', type: 'button', text: 'بله، برای همیشه حذف شود' }), no = h('button', { class: 'btn btn--ghost', type: 'button', text: 'انصراف' });
    const msg = h('p', { class: 'form-error', role: 'alert', text: 'مطمئنی؟ این کار برگشت‌پذیر نیست.' });
    danger.replaceChildren(h('h3', { text: 'حذف درخت' }), msg, h('div', { class: 'share-apps' }, yes, no)); yes.focus();
    no.addEventListener('click', () => { m.close(); });
    yes.addEventListener('click', async () => {
      yes.disabled = true;
      try {
        const ok = await api.ownerDelete(ctx.slug, ctx.token);
        if (!ok) { msg.textContent = 'کلید مدیریت معتبر نیست.'; yes.disabled = false; return; }
        clearToken(ctx.slug); m.close(); toast('درخت حذف شد.'); ctx.app.go(location.pathname);
      } catch (ex) { msg.textContent = errText(ex); yes.disabled = false; }
    });
  });
}
