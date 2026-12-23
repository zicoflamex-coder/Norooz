// ابزارهای رابط: ساخت عنصر، پنجره‌ی گفتگو، اعلان، کپی
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}

export function modal({ labelledBy, cls = '', content, onClose, dismissible = true }) {
  const dlg = h('dialog', { class: `modal ${cls}`, 'aria-labelledby': labelledBy });
  const frame = h('div', { class: 'modal-frame' });
  const x = h('button', { class: 'modal-x', type: 'button', 'aria-label': 'بستن', text: '✕' });
  frame.append(x, content); dlg.append(frame); document.body.append(dlg);
  let closed = false;
  const close = () => {
    if (closed) return; closed = true; dlg.classList.add('closing');
    const done = () => { try { dlg.close(); } catch { /* already closed */ } dlg.remove(); onClose?.(); };
    reduceMotion() ? done() : setTimeout(done, 220);
  };
  x.addEventListener('click', close);
  if (dismissible) dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.showModal();
  return { el: dlg, close };
}

export function toast(msg, kind = 'info') {
  const box = document.getElementById('toasts');
  const t = h('div', { class: `toast toast--${kind}`, text: msg });
  box.append(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback below */ }
  const ta = h('textarea', { 'aria-hidden': 'true', tabindex: '-1', readonly: true }); ta.value = text;
  ta.className = 'sr-only'; document.body.append(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove(); return ok;
}

export const treeUrl = slug => `${location.origin}${location.pathname}?t=${encodeURIComponent(slug)}`;

// رزت تخت‌جمشید به‌عنوان نشان
export const rosette = (cls = 'rosette') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '-32 -32 64 64'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  const petals = Array.from({ length: 12 }, (_, i) => `<ellipse cy="-21" rx="5" ry="10" transform="rotate(${i * 30})"/>`).join('');
  s.innerHTML = `<g fill="currentColor" opacity=".9">${petals}</g><circle r="12" fill="none" stroke="currentColor" stroke-width="2"/><circle r="5" fill="currentColor"/>`;
  return s;
};

export const stateBox = ({ title, text, action, icon = 'rosette' }) =>
  h('div', { class: 'state-box', role: 'status' }, rosette('state-icon'), h('h2', { class: 'display', text: title }), h('p', { text }), action || null);
