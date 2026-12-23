import { api, configured } from './api.js';
import { syncClock } from './clock.js';
import { startAmbient } from './particles.js';
import { renderHome } from './views/home.js';
import { renderTree } from './views/tree.js';
import { renderSuccess } from './views/success.js';
import { openCreate } from './views/create.js';
import { fmtDay, errText } from './i18n.js';
import { getUnlockMs } from './clock.js';

const main = document.getElementById('app');
let cleanup = null;
const app = {
  mount(node, clean) { cleanup?.(); cleanup = clean || null; main.replaceChildren(node); window.scrollTo(0, 0); main.focus({ preventScroll: true }); },
  go(url) { history.pushState(null, '', url); route(); },
  openCreate: () => openCreate(app),
  showSuccess: r => renderSuccess(app, r)
};

function route() {
  app.nav = (app.nav || 0) + 1;
  const slug = (new URLSearchParams(location.search).get('t') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  slug ? renderTree(app, slug) : renderHome(app);
}

async function boot() {
  startAmbient(document.getElementById('ambient'));
  document.getElementById('navCreate').addEventListener('click', () => app.openCreate());
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.hash && u.pathname === location.pathname && !u.search) return;
    if (u.pathname === location.pathname) { e.preventDefault(); app.go(u.search || location.pathname); }
  });
  addEventListener('popstate', route);
  if (configured) { try { const i = await api.siteInfo(); syncClock(i.server_now, i.unlock_at); } catch { /* ساعت دستگاه + مقدار ثابت */ } }
  document.getElementById('navUnlock').textContent = `قفل نامه‌ها: ${fmtDay(getUnlockMs())}`;
  route();
}
boot();
