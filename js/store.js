// نگهداری کلید مدیریت در همین مرورگر (هرگز به پایگاه داده‌ی عمومی نمی‌رود)
const key = slug => `norooz_owner_${slug}`;
export const getToken = slug => { try { return localStorage.getItem(key(slug)); } catch { return null; } };
export const setToken = (slug, t) => { try { localStorage.setItem(key(slug), t); return true; } catch { return false; } };
export const clearToken = slug => { try { localStorage.removeItem(key(slug)); } catch { /* ignore */ } };
