// سرور آزمایشی: همان قرارداد RPCهای supabase/schema.sql را در حافظه شبیه‌سازی می‌کند (فقط برای تست محلی).
// این فایل جایگزین Supabase نیست و در محصول نهایی استفاده نمی‌شود.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const UNLOCK = Date.parse('2027-03-20T20:24:43Z');
let nowMs = Date.parse('2026-12-21T10:00:00Z'), tick0 = Date.now();
const now = () => nowMs + (Date.now() - tick0);
const trees = new Map(), wishes = [], secrets = new Map(), rate = []; const log = [];
const RESERVED = ['admin','api','create','new','owner','norooz','www','tree','help','login','static'];
const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const clean = (s, ml) => String(s ?? '').replace(ml ? /[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g : /[\x01-\x1F\x7F]/g, '').replace(/[\u202A-\u202E\u2066-\u2069\u200B\uFEFF]/g, '').trim();
const E = c => { const e = new Error(c); e.nrz = c; return e; };
const hit = (b, k, lim, win) => { const t = now(); if (rate.filter(r => r.b === b && r.k === k && r.t > t - win).length >= lim) throw E('NRZ_RATE_LIMIT'); rate.push({ b, k, t }); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const iso = ms => new Date(ms).toISOString();
const treeOut = t => ({ slug: t.slug, title: t.title, description: t.description, theme: t.theme, unlock_at: iso(UNLOCK), created_at: t.created_at, server_now: iso(now()), unlocked: now() >= UNLOCK, wish_count: wishes.filter(w => w.tree === t.slug).length });
const RPC = {
  get_site_info: () => ({ server_now: iso(now()), unlock_at: iso(UNLOCK) }),
  check_slug: a => !!a.p_slug && SLUG.test(a.p_slug) && !trees.has(a.p_slug) && !RESERVED.includes(a.p_slug),
  create_tree(a) {
    if (a.p_hp) throw E('NRZ_SPAM');
    const title = clean(a.p_title), desc = clean(a.p_description) || null, theme = a.p_theme || 'persepolis';
    if ([...title].length < 2 || [...title].length > 50) throw E('NRZ_BAD_TITLE');
    if (desc && [...desc].length > 140) throw E('NRZ_BAD_DESC');
    if (!['persepolis','firuzeh','lajvard','anar'].includes(theme)) throw E('NRZ_BAD_THEME');
    hit('tree_h', 'ip', 5, 36e5);
    let slug = (a.p_slug || '').trim().toLowerCase();
    if (slug) { if (!SLUG.test(slug) || slug.includes('--')) throw E('NRZ_BAD_SLUG'); if (!RPC.check_slug({ p_slug: slug })) throw E('NRZ_SLUG_TAKEN'); } else slug = crypto.randomBytes(5).toString('hex');
    const token = crypto.randomBytes(24).toString('hex');
    trees.set(slug, { slug, title, description: desc, theme, created_at: iso(now()) }); secrets.set(slug, sha(token));
    return { slug, owner_token: token, unlock_at: iso(UNLOCK) };
  },
  get_tree: a => { const t = trees.get(String(a.p_slug).toLowerCase()); return t ? treeOut(t) : null; },
  get_ornaments: a => wishes.filter(w => w.tree === a.p_slug).slice(-200).map(w => ({ id: w.id, kind: w.kind, size: w.size, created_at: w.created_at })),
  send_wish(a) {
    if (a.p_hp) throw E('NRZ_SPAM');
    const msg = clean(a.p_message, true); let name = clean(a.p_sender_name) || null; const anon = !!a.p_anonymous;
    if ([...msg].length < 3 || [...msg].length > 500) throw E('NRZ_BAD_MESSAGE');
    if (anon) name = null; else if (!name || [...name].length < 2 || [...name].length > 40) throw E('NRZ_BAD_NAME');
    if (/(https?:\/\/|www\.|t\.me\/|@[a-z0-9_]{4,})/i.test(msg)) throw E('NRZ_LINKS');
    const t = trees.get(a.p_slug); if (!t) throw E('NRZ_NOT_FOUND'); if (now() >= UNLOCK) throw E('NRZ_CLOSED');
    if (wishes.filter(w => w.tree === t.slug).length >= 500) throw E('NRZ_FULL');
    hit('wish_t', 'ip' + t.slug, 4, 6e5);
    const fp = sha(msg.toLowerCase()); if (wishes.some(w => w.tree === t.slug && w.fp === fp && w.t > now() - 864e5)) throw E('NRZ_DUPLICATE');
    const w = { id: crypto.randomUUID(), tree: t.slug, sender_name: name, is_anonymous: anon, message: msg, kind: Math.floor(Math.random() * 6), size: Math.floor(Math.random() * 3), fp, t: now(), created_at: iso(now()) };
    wishes.push(w); return { id: w.id, kind: w.kind, size: w.size, wish_count: wishes.filter(x => x.tree === t.slug).length };
  },
  get_wishes(a) {
    const t = trees.get(a.p_slug); if (!t) throw E('NRZ_NOT_FOUND'); if (now() < UNLOCK) throw E('NRZ_LOCKED');
    return wishes.filter(w => w.tree === t.slug).map(w => ({ id: w.id, sender_name: w.is_anonymous ? null : w.sender_name, is_anonymous: w.is_anonymous, message: w.message, kind: w.kind, size: w.size, created_at: w.created_at }));
  },
  owner_verify: a => secrets.get(a.p_slug) === sha(a.p_token || ''),
  owner_update_tree(a) { if (secrets.get(a.p_slug) !== sha(a.p_token || '')) return false; const t = trees.get(a.p_slug); t.title = clean(a.p_title); t.description = clean(a.p_description) || null; t.theme = a.p_theme; return true; },
  owner_delete_tree(a) { if (secrets.get(a.p_slug) !== sha(a.p_token || '')) return false; trees.delete(a.p_slug); secrets.delete(a.p_slug); for (let i = wishes.length - 1; i >= 0; i--) if (wishes[i].tree === a.p_slug) wishes.splice(i, 1); return true; }
};
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let body = '';
  req.on('data', c => body += c); req.on('end', () => {
    if (u.pathname === '/__mock/now') { nowMs = Date.parse(JSON.parse(body).iso); tick0 = Date.now(); return send(res, 200, { ok: true }); }
    if (u.pathname === '/__mock/reset') { trees.clear(); wishes.length = 0; secrets.clear(); rate.length = 0; log.length = 0; return send(res, 200, { ok: true }); }
    if (u.pathname === '/__mock/log') return send(res, 200, log);
    if (u.pathname.startsWith('/rest/v1/rpc/')) {
      const fn = u.pathname.split('/').pop(); log.push({ fn, direct: false });
      if (!RPC[fn]) return send(res, 404, { message: 'function not found' });
      try { return send(res, 200, JSON.stringify(RPC[fn](JSON.parse(body || '{}')) ?? null)); } catch (e) { return send(res, 400, { code: 'P0001', message: e.nrz || String(e) }); }
    }
    if (u.pathname.startsWith('/rest/v1/')) { log.push({ fn: u.pathname, direct: true }); return send(res, 401, { code: '42501', message: 'permission denied for table ' + u.pathname.split('/').pop() }); }
    if (u.pathname === '/config.js') return send(res, 200, `window.NOROOZ_CONFIG={SUPABASE_URL:location.origin,SUPABASE_ANON_KEY:'mock-anon-key-for-local-tests'};`, 'text/javascript');
    let f = path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, fs.readFileSync(f), MIME[path.extname(f)] || 'application/octet-stream');
  });
}).listen(8765, () => console.log('mock on 8765'));
