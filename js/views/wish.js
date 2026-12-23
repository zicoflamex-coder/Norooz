import { api } from '../api.js';
import { errText } from '../i18n.js';
import { h, modal, rosette } from '../ui.js';
import { field, bindCounter, honeypot } from './forms.js';

export function openWish(ctx) {
  const sender = h('input', { id: 'w-name', name: 'sender', type: 'text', maxlength: '40', autocomplete: 'off', placeholder: 'نام یا لقب تو' });
  const msg = h('textarea', { id: 'w-msg', name: 'message', rows: '6', maxlength: '500', required: true, placeholder: 'از ته دل برایش آرزوی خوبی بنویس…', 'aria-describedby': 'w-count' });
  const count = h('span', { class: 'counter', id: 'w-count' });
  const anon = h('input', { id: 'w-anon', type: 'checkbox', name: 'anonymous' });
  const err = h('p', { class: 'form-error', role: 'alert' });
  const submit = h('button', { class: 'btn btn--primary btn--wide', type: 'submit', text: 'آویختن گوی' });
  const form = h('form', { class: 'form', novalidate: true },
    field({ id: 'w-name', label: 'نام فرستنده', control: sender }),
    h('label', { class: 'check', for: 'w-anon' }, anon, h('span', { text: 'ناشناس بفرست' })),
    field({ id: 'w-msg', label: 'نامه یا آرزوی تو', control: msg }),
    h('div', { class: 'counter-row' }, h('span', { class: 'hint', text: 'تا لحظه‌ی تحویل سال، هیچ‌کس نمی‌تواند این متن را بخواند.' }), count),
    honeypot(), err, submit);
  bindCounter(msg, count, 500);
  anon.addEventListener('change', () => { sender.disabled = anon.checked; sender.closest('.field').classList.toggle('is-disabled', anon.checked); });
  const body = h('div', { class: 'modal-body' }, h('h2', { id: 'wish-h', class: 'display', text: `آرزویت را به «${ctx.tree.title}» بیاویز` }), form);
  const m = modal({ labelledBy: 'wish-h', content: body });
  setTimeout(() => (sender.disabled ? msg : sender).focus(), 60);

  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const text = msg.value.trim(), name = sender.value.trim();
    if ([...text].length < 3) { err.textContent = 'نامه باید دست‌کم ۳ نویسه باشد.'; msg.focus(); return; }
    if (!anon.checked && [...name].length < 2) { err.textContent = 'نامت را بنویس یا گزینه‌ی «ناشناس» را روشن کن.'; sender.focus(); return; }
    submit.disabled = true; submit.textContent = 'در حال آویختن…'; form.setAttribute('aria-busy', 'true');
    try {
      const res = await api.sendWish({ slug: ctx.slug, sender: name, message: text, anonymous: anon.checked, hp: form.website.value });
      const done = h('div', { class: 'sent', role: 'status' }, h('div', { class: 'sent-seal' }, rosette('sent-rose'), h('span', { class: 'sent-check', 'aria-hidden': 'true' })),
        h('h2', { id: 'wish-h', class: 'display', text: 'گوی تو آویخته شد' }), h('p', { text: 'نامه‌ات در سرور قفل شد و در لحظه‌ی تحویل سال ۱۴۰۶ باز می‌شود.' }),
        h('button', { class: 'btn btn--primary', type: 'button', text: 'دیدن گوی روی درخت', onclick: () => m.close() }));
      body.replaceChildren(done); done.querySelector('button').focus();
      const autoClose = setTimeout(() => m.close(), 3200);
      done.querySelector('button').addEventListener('click', () => clearTimeout(autoClose));
      ctx.onSent(res);
    } catch (ex) {
      err.textContent = errText(ex); submit.disabled = false; submit.textContent = 'آویختن گوی'; form.removeAttribute('aria-busy');
    }
  });
}
