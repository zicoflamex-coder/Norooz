// متن‌ها و قالب‌بندی فارسی
const nf = new Intl.NumberFormat('fa-IR');
export const fa = n => nf.format(n);
export const pad2 = n => new Intl.NumberFormat('fa-IR', { minimumIntegerDigits: 2, useGrouping: false }).format(n);

const tehranFull = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: 'Asia/Tehran', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});
const tehranDay = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric' });
export const fmtUnlock = ms => tehranFull.format(ms);
export const fmtDay = ms => tehranDay.format(ms);

export const THEMES = {
  persepolis: { label: 'تخت‌جمشید', hint: 'زر و عاج' },
  firuzeh: { label: 'فیروزه', hint: 'آبی فیروزه‌ای' },
  lajvard: { label: 'لاجورد', hint: 'سرمه‌ای و نقره‌ای' },
  anar: { label: 'انار', hint: 'سرخ و مس' }
};

export const ERRORS = {
  NETWORK: 'اتصال به سرور برقرار نشد. اینترنت خود را بررسی کنید و دوباره تلاش کنید.',
  TIMEOUT: 'پاسخ سرور دیر شد. چند لحظه بعد دوباره تلاش کنید.',
  SERVER: 'خطایی در سرور رخ داد. کمی بعد دوباره تلاش کنید.',
  NOT_CONFIGURED: 'پایگاه داده هنوز تنظیم نشده است. راهنمای README را دنبال کنید.',
  NRZ_RATE_LIMIT: 'درخواست‌های زیادی فرستاده‌اید. کمی صبر کنید و دوباره تلاش کنید.',
  NRZ_SPAM: 'این درخواست مشکوک به هرزنامه بود و پذیرفته نشد.',
  NRZ_BAD_TITLE: 'نام درخت باید ۲ تا ۵۰ نویسه باشد.',
  NRZ_BAD_DESC: 'توضیح درخت نباید از ۱۴۰ نویسه بیشتر باشد.',
  NRZ_BAD_THEME: 'طرح انتخابی معتبر نیست.',
  NRZ_BAD_SLUG: 'نشانی درخت فقط می‌تواند حروف انگلیسی کوچک، عدد و خط تیره باشد (۳ تا ۴۰ نویسه).',
  NRZ_SLUG_TAKEN: 'این نشانی قبلاً گرفته شده است. نشانی دیگری امتحان کنید.',
  NRZ_BAD_MESSAGE: 'متن نامه باید ۳ تا ۵۰۰ نویسه باشد.',
  NRZ_BAD_NAME: 'نام فرستنده باید ۲ تا ۴۰ نویسه باشد، یا حالت ناشناس را روشن کنید.',
  NRZ_LINKS: 'برای امنیت، نامه نمی‌تواند پیوند یا شناسه شبکه اجتماعی داشته باشد.',
  NRZ_NOT_FOUND: 'این درخت پیدا نشد.',
  NRZ_CLOSED: 'زمان آویختن آرزو به پایان رسیده است.',
  NRZ_FULL: 'این درخت پر شده است و دیگر گویی نمی‌پذیرد.',
  NRZ_DUPLICATE: 'همین نامه چند لحظه پیش روی این درخت آویخته شد.',
  NRZ_LOCKED: 'نامه‌ها هنوز بسته‌اند و تا لحظه تحویل سال باز نمی‌شوند.',
  NRZ_SERVER: 'خطایی در سرور رخ داد. دوباره تلاش کنید.'
};
export const errText = e => ERRORS[e?.code] || ERRORS.SERVER;
