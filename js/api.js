// تنها لایه ارتباط با Supabase: فقط RPCها (هیچ دسترسی مستقیم به جدول‌ها)
const cfg = window.NOROOZ_CONFIG || {};
export const configured = !!(cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes('YOUR-PROJECT') &&
  cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes('YOUR_'));

export class ApiError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

async function rpc(fn, args = {}) {
  if (!configured) throw new ApiError('NOT_CONFIGURED');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  let res;
  try {
    res = await fetch(`${cfg.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
      method: 'POST', signal: ctl.signal,
      headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: `Bearer ${cfg.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
  } catch (e) {
    throw new ApiError(e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK');
  } finally { clearTimeout(timer); }
  let body = null;
  try { body = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const m = String(body?.message || '');
    const code = /NRZ_[A-Z_]+/.exec(m)?.[0] || 'SERVER';
    throw new ApiError(code, m);
  }
  return body;
}

export const api = {
  siteInfo: () => rpc('get_site_info'),
  checkSlug: slug => rpc('check_slug', { p_slug: slug }),
  createTree: ({ title, slug, description, theme, hp }) =>
    rpc('create_tree', { p_title: title, p_slug: slug || null, p_description: description || null, p_theme: theme, p_hp: hp || null }),
  getTree: slug => rpc('get_tree', { p_slug: slug }),
  getOrnaments: slug => rpc('get_ornaments', { p_slug: slug }),
  sendWish: ({ slug, sender, message, anonymous, hp }) =>
    rpc('send_wish', { p_slug: slug, p_sender_name: anonymous ? null : sender, p_message: message, p_anonymous: anonymous, p_hp: hp || null }),
  getWishes: slug => rpc('get_wishes', { p_slug: slug }),
  ownerVerify: (slug, token) => rpc('owner_verify', { p_slug: slug, p_token: token }),
  ownerUpdate: (slug, token, { title, description, theme }) =>
    rpc('owner_update_tree', { p_slug: slug, p_token: token, p_title: title, p_description: description || null, p_theme: theme }),
  ownerDelete: (slug, token) => rpc('owner_delete_tree', { p_slug: slug, p_token: token })
};
