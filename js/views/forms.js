import { h } from '../ui.js';
import { fa, THEMES } from '../i18n.js';

export const field = ({ id, label, hint, control, optional }) =>
  h('div', { class: 'field' }, h('label', { for: id }, label, optional ? h('span', { class: 'opt', text: ' (اختیاری)' }) : null), control,
    hint ? h('p', { class: 'hint', id: `${id}-hint`, text: hint }) : null);

export function themeRadios(name, value = 'persepolis') {
  const box = h('div', { class: 'themes', role: 'radiogroup', 'aria-label': 'طرح درخت' });
  Object.entries(THEMES).forEach(([k, t]) => {
    const input = h('input', { type: 'radio', name, value: k, class: 'sr-only', checked: k === value });
    box.append(h('label', { class: `theme-opt theme-${k}` }, input, h('span', { class: 'swatch', 'aria-hidden': 'true' }), h('span', { class: 'tname', text: t.label }), h('span', { class: 'thint', text: t.hint })));
  });
  return box;
}
export const themeValue = (form, name) => form.querySelector(`input[name="${name}"]:checked`)?.value || 'persepolis';

export function bindCounter(input, out, max) {
  const upd = () => { const n = [...input.value].length; out.textContent = `${fa(n)} از ${fa(max)}`; out.classList.toggle('warn', n > max * 0.9); };
  input.addEventListener('input', upd); upd(); return upd;
}
export const honeypot = () => h('div', { class: 'hp', 'aria-hidden': 'true' }, h('label', { for: 'hp-site', text: 'وب‌سایت' }), h('input', { id: 'hp-site', name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' }));
