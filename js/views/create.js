import { api } from '../api.js';
import { errText } from '../i18n.js';
import { h, modal, treeUrl } from '../ui.js';
import { field, themeRadios, themeValue, bindCounter, honeypot } from './forms.js';
import { setToken } from '../store.js';

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export function openCreate(app) {
  const title = h('input', { id: 'c-title', name: 'title', type: 'text', maxlength: '50', required: true, autocomplete: 'off', placeholder: 'مثلاً: درخت آرزوهای سارا' });
  const slug = h('input', { id: 'c-slug', name: 'slug', type: 'text', maxlength: '40', dir: 'ltr', autocomplete: 'off', spellcheck: 'false', placeholder: 'sara-tree', 'aria-describedby': 'c-slug-hint c-slug-state' });
  const slugState = h('p', { id: 'c-slug-state', class: 'hint', role: 'status' });
  const desc = h('textarea', { id: 'c-desc', name: 'description', maxlength: '140', rows: '2', placeholder: 'یک جمله برای مهمان‌هایی که به درختت می‌آیند' });
  const descCount = h('span', { class: 'counter' });
  const err = h('p', { class: 'form-error', role: 'alert' });
  const submit = h('button', { class: 'btn btn--primary btn--wide', type: 'submit', text: 'ساختن درخت' });
  const preview = h('span', { class: 'url-preview', dir: 'ltr' });
  const form = h('form', { novalidate: true, class: 'form' },
    field({ id: 'c-title', label: 'نام نمایشی', control: title }),
    field({ id: 'c-slug', label: 'نشانی درخت', optional: true, control: slug, hint: 'حروف انگلیسی کوچک، عدد و خط تیره. اگر خالی بگذارید، نشانی تصادفی ساخته می‌شود.' }),
    h('div', { class: 'slug-line' }, preview, slugState),
    field({ id: 'c-desc', label: 'توضیح کوتاه', optional: true, control: desc }),
    h('div', { class: 'counter-row' }, descCount),
    h('fieldset', { class: 'fieldset' }, h('legend', { text: 'طرح درخت' }), themeRadios('theme')),
    honeypot(), err, submit);
  bindCounter(desc, descCount, 140);
  const content = h('div', { class: 'modal-body' }, h('h2', { id: 'create-h', class: 'display', text: 'درخت خودت را بساز' }), h('p', { class: 'sub', text: 'چند ثانیه کافی است. بعد از ساخت، پیوند درخت را برای دوستانت می‌فرستی.' }), form);
  const m = modal({ labelledBy: 'create-h', content });
  setTimeout(() => title.focus(), 60);

  const base = `${location.host}${location.pathname}?t=`;
  let seq = 0, timer, slugOk = true;
  const setPreview = () => { preview.textContent = slug.value ? base + slug.value : ''; };
  slug.addEventListener('input', () => {
    slug.value = slug.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''); setPreview();
    clearTimeout(timer); slugState.textContent = ''; slugState.className = 'hint'; slugOk = true;
    const v = slug.value; if (!v) return;
    if (!SLUG_RE.test(v) || v.includes('--')) { slugOk = false; slugState.textContent = 'نشانی باید ۳ تا ۴۰ نویسه باشد و با حرف یا عدد شروع و تمام شود.'; slugState.className = 'hint bad'; return; }
    const my = ++seq; slugState.textContent = 'در حال بررسی…';
    timer = setTimeout(async () => {
      try { const ok = await api.checkSlug(v); if (my !== seq) return; slugOk = !!ok; slugState.textContent = ok ? 'این نشانی آزاد است.' : 'این نشانی گرفته شده است.'; slugState.className = 'hint ' + (ok ? 'good' : 'bad'); }
      catch { if (my === seq) { slugState.textContent = ''; } }
    }, 450);
  });

  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const t = title.value.trim();
    if ([...t].length < 2) { err.textContent = 'نام نمایشی باید دست‌کم ۲ نویسه باشد.'; title.focus(); return; }
    if (!slugOk) { err.textContent = 'نشانی انتخابی معتبر یا آزاد نیست.'; slug.focus(); return; }
    submit.disabled = true; submit.textContent = 'در حال ساختن درخت…'; form.setAttribute('aria-busy', 'true');
    try {
      const theme = themeValue(form, 'theme');
      const res = await api.createTree({ title: t, slug: slug.value, description: desc.value.trim(), theme, hp: form.website.value });
      setToken(res.slug, res.owner_token);
      m.close(); app.showSuccess({ slug: res.slug, token: res.owner_token, title: t, theme, description: desc.value.trim(), url: treeUrl(res.slug) });
    } catch (ex) {
      err.textContent = errText(ex); submit.disabled = false; submit.textContent = 'ساختن درخت'; form.removeAttribute('aria-busy');
      if (ex.code === 'NRZ_SLUG_TAKEN') { slugOk = false; slug.focus(); }
    }
  });
}
