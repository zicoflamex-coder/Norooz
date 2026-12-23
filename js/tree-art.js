// درخت زندگی ایرانی (SVG): تنه، شاخه‌ها، برگ‌ها، تاج گل‌ختایی و گوی‌های آویزان
const NS = 'http://www.w3.org/2000/svg';
const CAP = 90;                      // بیشینه گوی‌های نمایش‌داده‌شده برای روان ماندن روی موبایل
let uid = 0;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u*u*u*p[0][i] + 3*u*u*t*p[1][i] + 3*u*t*t*p[2][i] + t*t*t*p[3][i]); };
const mirror = p => p.map(([x, y]) => [600 - x, y]);
const f = n => Math.round(n * 10) / 10;
const star = (n, ro, ri, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? ri : ro, a = rot + i * Math.PI / n; return `${f(Math.cos(a) * r)},${f(Math.sin(a) * r)}`; }).join(' ');

const BRANCHES = (() => {
  const L = [
    { p: [[293,428],[245,422],[190,396],[128,342]], w: 9, r: 54 },
    { p: [[291,406],[250,380],[205,336],[165,262]], w: 8.5, r: 52 },
    { p: [[293,388],[268,336],[248,270],[222,196]], w: 8, r: 50 }
  ];
  return [{ p: [[300,418],[299,340],[301,262],[300,168]], w: 11, r: 56 },
    ...L, ...L.map(b => ({ ...b, p: mirror(b.p) }))];
})();

const GRADS = (p) => `
<radialGradient id="${p}gold" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6d6"/><stop offset=".3" stop-color="#e8c36e"/><stop offset=".72" stop-color="#a8742b"/><stop offset="1" stop-color="#5a3a17"/></radialGradient>
<radialGradient id="${p}turq" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e9fffb"/><stop offset=".3" stop-color="#5fe0d0"/><stop offset=".72" stop-color="#17897d"/><stop offset="1" stop-color="#0a3f3b"/></radialGradient>
<radialGradient id="${p}lapis" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e2e9ff"/><stop offset=".28" stop-color="#7491f2"/><stop offset=".72" stop-color="#22399c"/><stop offset="1" stop-color="#0d1a4f"/></radialGradient>
<radialGradient id="${p}rose" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe6de"/><stop offset=".28" stop-color="#f08a78"/><stop offset=".72" stop-color="#b0302a"/><stop offset="1" stop-color="#5a1414"/></radialGradient>
<radialGradient id="${p}hGold"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}hTurq"><stop offset="0" stop-color="#6ff3e2" stop-opacity=".7"/><stop offset="1" stop-color="#6ff3e2" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}hBlue"><stop offset="0" stop-color="#8aa4ff" stop-opacity=".7"/><stop offset="1" stop-color="#8aa4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}hRose"><stop offset="0" stop-color="#ff9d8a" stop-opacity=".7"/><stop offset="1" stop-color="#ff9d8a" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}glow"><stop class="glow-0" offset="0"/><stop class="glow-1" offset="1"/></radialGradient>
<linearGradient id="${p}trunk" x1="0" x2="1"><stop offset="0" stop-color="#2f1c0e"/><stop offset=".5" stop-color="#9a6a37"/><stop offset=".6" stop-color="#b98748"/><stop offset="1" stop-color="#3a2312"/></linearGradient>
<linearGradient id="${p}stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7f9a"/><stop offset="1" stop-color="#2b3550"/></linearGradient>
<linearGradient id="${p}cyp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c6a62"/><stop offset="1" stop-color="#0a2630"/></linearGradient>
<linearGradient id="${p}paper" x1="0" x2="1"><stop offset="0" stop-color="#e9dcc0"/><stop offset=".5" stop-color="#fbf3df"/><stop offset="1" stop-color="#e2d3b3"/></linearGradient>
<path id="${p}leaf" d="M0 0C5-6 7-17 0-27C-7-17-5-6 0 0Z"/>
<path id="${p}leaf2" d="M0 0C3-7 3-16 0-24C-3-16-3-7 0 0Z"/>`;

const HALO = ['hGold', 'hTurq', 'hBlue', 'hGold', 'hGold', 'hRose'];
const SIZES = [0.82, 1, 1.22];
const MEDAL = star(8, 9, 4.2);

function bodyMarkup(kind, p) {
  const cap = '<rect x="-3" y="-15" width="6" height="5" rx="1.2" fill="#8a5d22"/>';
  const shine = '<ellipse cx="-3.5" cy="-4" rx="3" ry="1.8" fill="#fff" opacity=".55" transform="rotate(-30 -3.5 -4)"/>';
  switch (kind) {
    case 0: return `${cap}<circle r="11" fill="url(#${p}gold)"/><path d="M-10.5 1Q0 5 10.5 1" fill="none" stroke="#fff0b8" stroke-opacity=".55"/>${shine}`;
    case 1: return `${cap}<circle r="11" fill="url(#${p}turq)"/><path d="M-10.5 1Q0 5 10.5 1" fill="none" stroke="#d8fff8" stroke-opacity=".5"/>${shine}`;
    case 2: return `${cap}<circle r="11" fill="url(#${p}lapis)"/><ellipse rx="11" ry="3.2" fill="none" stroke="#e3bd6a" stroke-width="1.6"/>${shine}`;
    case 3: return `<circle r="13" fill="url(#${p}gold)"/><circle r="10.5" fill="none" stroke="#fff0b8" stroke-opacity=".6" stroke-width=".8"/><polygon points="${MEDAL}" fill="#11776d"/><circle r="2.4" fill="#fbf3df"/>`;
    case 4: return `<ellipse cx="-12" rx="2.6" ry="8" fill="#cdbb95"/><ellipse cx="12" rx="2.6" ry="8" fill="#cdbb95"/><rect x="-12" y="-8" width="24" height="16" fill="url(#${p}paper)"/><rect x="-2.2" y="-8" width="4.4" height="16" fill="#a82d2a"/><circle r="3.4" fill="url(#${p}gold)"/><path d="M-9-3H-5M-9 0H-5M-9 3H-5M5-3H9M5 0H9M5 3H9" stroke="#8a7a58" stroke-width=".7" opacity=".7"/>`;
    default: return `<circle cy="2" r="10" fill="url(#${p}rose)"/><path d="M-4.5-6L-3.4-13L0-8.5L3.4-13L4.5-6Z" fill="#d49a3a" stroke="#8a5d22" stroke-width=".6"/>${shine.replace('cy="-4"', 'cy="-2"')}`;
  }
}

export function mountTree(host, { theme = 'persepolis', interactive = false, seed = 1406 } = {}) {
  const p = `t${++uid}-`;
  const rand = rng(seed);
  host.classList.add('tree-art'); host.dataset.theme = theme;

  // ---- foliage + slots
  const clusters = []; const leafGroups = [];
  BRANCHES.forEach((b, bi) => {
    let leaves = '';
    [0.42, 0.62, 0.82, 1].forEach((t, ti) => {
      const [cx, cy] = bez(b.p, t); const r = b.r * (0.62 + t * 0.5);
      clusters.push({ cx, cy, r, bi });
      for (let i = 0; i < 11; i++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9;
        const ang = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90 + (rand() - 0.5) * 70, s = 0.75 + rand() * 0.65;
        const k = rand(), cls = k < .3 ? 'la' : k < .6 ? 'lb' : k < .85 ? 'lc' : 'ld';
        leaves += `<use href="#${p}leaf${rand() < .35 ? '2' : ''}" class="${cls}${rand() < .12 ? ' lg' : ''}" transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)}) scale(${f(s)})"/>`;
      }
    });
    leafGroups.push(leaves);
  });
  // gold top cluster
  let topLeaves = '';
  for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (rand() - .5) * 2.2, d = 10 + rand() * 34; const x = 300 + Math.cos(a) * d, y = 148 + Math.sin(a) * d * .9; topLeaves += `<use href="#${p}leaf" class="${i % 3 ? 'lb' : 'lg ld'}" transform="translate(${f(x)} ${f(y)}) rotate(${f(a * 180 / Math.PI + 90)}) scale(${f(.8 + rand() * .5)})"/>`; }

  // slots: farthest-point ordering so a few ornaments already look balanced
  const pool = [];
  clusters.forEach(c => { for (let i = 0; i < 18; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * c.r * .85; pool.push({ x: c.cx + Math.cos(a) * d, y: c.cy + Math.sin(a) * d * .8, bi: c.bi }); } });
  const slots = [pool.splice(Math.floor(pool.length / 2), 1)[0]];
  while (slots.length < 78 && pool.length) {
    let best = -1, bd = -1;
    pool.forEach((c, i) => { let m = 1e9; for (const s of slots) { const d = Math.hypot(c.x - s.x, c.y - s.y); if (d < m) m = d; } if (m > bd) { bd = m; best = i; } });
    if (bd < 27) break; slots.push(pool.splice(best, 1)[0]);
  }
  slots.forEach(s => { s.len = 12 + rand() * 12; s.dur = 3.6 + rand() * 2.6; s.del = -rand() * 5; });

  // ---- static artwork
  const cypress = x => `<g transform="translate(${x} 592)"><g class="cyp"><path d="M0 0C-24-34-26-110 4-206C30-110 24-34 0 0Z" fill="url(#${p}cyp)" opacity=".85"/><path d="M0 0C-8-60-6-120 4-190" fill="none" stroke="#2bb6a8" stroke-opacity=".25"/></g></g>`;
  const rings = `<g class="rings"><circle cx="300" cy="300" r="262" fill="none" stroke="#d4a84b" stroke-opacity=".2"/><circle class="ring-dash" cx="300" cy="300" r="282" fill="none" stroke="#d4a84b" stroke-opacity=".28" stroke-dasharray="2 9" stroke-linecap="round"/></g>`;
  const petals = Array.from({ length: 16 }, (_, i) => `<ellipse cx="0" cy="-34" rx="3.4" ry="11" fill="#e3bd6a" opacity="${i % 2 ? .55 : .9}" transform="rotate(${i * 22.5})"/>`).join('');
  const crown = `<g transform="translate(300 98)"><circle class="crown-halo" r="86" fill="url(#${p}glow)"/><g class="crown-spin">${petals}</g><polygon points="${star(8, 25, 11)}" fill="url(#${p}gold)" stroke="#fff0b8" stroke-width=".8"/><polygon points="${star(8, 13, 6, -Math.PI / 2 + Math.PI / 8)}" fill="#11776d"/><circle r="4" fill="#fbf3df"/></g>`;
  const steps = `<rect x="140" y="584" width="320" height="16" rx="2" fill="url(#${p}stone)"/><rect x="180" y="570" width="240" height="14" rx="2" fill="url(#${p}stone)"/><rect x="218" y="558" width="164" height="12" rx="2" fill="url(#${p}stone)"/>` +
    Array.from({ length: 9 }, (_, i) => `<rect x="${156 + i * 34}" y="588" width="14" height="6" rx="1" fill="#d4a84b" opacity=".35"/>`).join('');
  const trunk = `<path d="M262 562C282 536 286 480 284 424C283 404 280 392 276 376L324 376C320 392 317 404 316 424C314 480 318 536 338 562Z" fill="url(#${p}trunk)"/><path d="M296 540C292 490 294 440 292 396M306 520C310 480 306 440 308 400" stroke="#3a2312" stroke-opacity=".5" fill="none"/>`;
  const branchSVG = BRANCHES.map((b, i) => {
    const d = `M${b.p[0]}C${b.p[1]} ${b.p[2]} ${b.p[3]}`;
    return `<g class="sway" data-i="${i}"><path d="${d}" fill="none" stroke="url(#${p}trunk)" stroke-width="${b.w}" stroke-linecap="round"/><g>${leafGroups[i]}</g></g>`;
  }).join('');
  const ornLayers = BRANCHES.map((_, i) => `<g class="sway orn-layer" data-i="${i}"></g>`).join('');

  host.replaceChildren();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 600 620'); svg.setAttribute('role', 'img'); svg.setAttribute('class', 'tree-svg');
  svg.setAttribute('aria-label', interactive ? 'درخت آرزوهای نوروزی با گوی‌های آویخته' : 'تصویر درخت آرزوهای نوروزی');
  svg.innerHTML = `<defs>${GRADS(p)}</defs>
    <circle cx="300" cy="260" r="270" fill="url(#${p}glow)" class="aura"/>${rings}
    <g class="cyp-wrap">${cypress(72)}${cypress(528)}</g>${steps}${trunk}${branchSVG}
    <g class="sway top-sway" data-i="top">${topLeaves.replace(/<use /g, '<use ')}</g>${crown}${ornLayers}`;
  host.append(svg);

  // per-element animation params (CSSOM; allowed under strict CSP)
  const swayEls = [...svg.querySelectorAll('.sway')];
  swayEls.forEach(el => {
    const i = el.dataset.i; const b = i === 'top' ? { p: [[300, 168]] } : BRANCHES[+i];
    const [ox, oy] = b.p[0]; const dir = (i === 'top' ? 0 : (b.p[3][0] < 300 ? -1 : 1));
    el.style.transformOrigin = `${ox}px ${oy}px`;
    el.style.setProperty('--dur', `${6 + (+i || 0) * 0.55}s`);
    el.style.setProperty('--del', `${-(+i || 1) * 0.9}s`);
    el.style.setProperty('--amp', `${(1.1 + ((+i || 0) % 3) * 0.25) * (dir || 1)}deg`);
  });
  svg.querySelector('.ring-dash').style.transformOrigin = '300px 300px';
  svg.querySelectorAll('.cyp').forEach((c, k) => { c.style.transformOrigin = '0 0'; c.style.setProperty('--del', `${-k * 2}s`); });
  const layers = [...svg.querySelectorAll('.orn-layer')];

  // ---- ornaments
  let items = []; let cursor = 0; let selectCb = null; let n = 0;
  function build(item, slotIdx, { animate }) {
    const s = slots[slotIdx % slots.length]; const round = Math.floor(slotIdx / slots.length);
    const x = s.x + round * 9, y = s.y + round * 6, sc = SIZES[item.size ?? 1] * (round ? .9 : 1);
    const kind = (item.kind ?? 0) % 6; const L = s.len;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${f(x)} ${f(y)})`); g.setAttribute('class', 'orn' + (animate ? ' orn--new' : ' orn--in'));
    if (interactive) { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-haspopup', 'dialog'); g.setAttribute('aria-label', `نامه شماره ${new Intl.NumberFormat('fa-IR').format(item.n)}`); g.dataset.id = item.id; }
    g.innerHTML = `<g class="drop"><g class="swing"><line y2="${f(L)}" stroke="#e3c98a" stroke-width=".9" opacity=".85"/>
      <g transform="translate(0 ${f(L)}) scale(${sc})"><circle class="halo" r="24" fill="url(#${p}${HALO[kind]})"/>${bodyMarkup(kind, p)}${interactive ? '<circle r="22" fill="transparent" class="hit"/><circle class="focus-ring" r="17" fill="none"/>' : ''}</g></g></g>`;
    const sw = g.querySelector('.swing'); sw.style.setProperty('--sd', `${s.dur}s`); sw.style.setProperty('--sl', `${s.del}s`);
    g.querySelector('.drop').style.setProperty('--fall', `${f(-(y + 60))}px`);
    if (animate) {
      g.addEventListener('animationend', function once(e) {
        if (e.animationName !== 'dropIn') return; g.removeEventListener('animationend', once);
        g.classList.remove('orn--new');
        const sp = document.createElementNS(NS, 'g'); sp.setAttribute('class', 'spark'); sp.setAttribute('transform', `translate(0 ${f(L)})`);
        sp.innerHTML = Array.from({ length: 8 }, (_, k) => `<circle r="1.8" fill="#ffe7a1" class="sp" data-k="${k}"/>`).join('');
        sp.querySelectorAll('.sp').forEach((c, k) => { const a = k * Math.PI / 4; c.style.setProperty('--dx', `${f(Math.cos(a) * 26)}px`); c.style.setProperty('--dy', `${f(Math.sin(a) * 26)}px`); });
        g.append(sp); setTimeout(() => sp.remove(), 900);
      });
    } else g.style.setProperty('--stagger', `${Math.min(slotIdx, 40) * 22}ms`);
    layers[s.bi].append(g); return g;
  }
  const api = {
    setOrnaments(list) {
      items.forEach(i => i.el.remove()); items = []; cursor = 0; n = list.length;
      list.slice(-CAP).forEach((o, k) => { const idx = cursor++; items.push({ ...o, n: n - Math.min(list.length, CAP) + k + 1, slot: idx, el: build({ ...o, n: n - Math.min(list.length, CAP) + k + 1 }, idx, { animate: false }) }); });
    },
    add(o, { animate = true } = {}) {
      n += 1; let idx;
      if (items.length >= CAP) { const old = items.shift(); idx = old.slot; old.el.remove(); } else idx = cursor++;
      const el = build({ ...o, n }, idx, { animate }); items.push({ ...o, n, slot: idx, el }); return el;
    },
    get hiddenCount() { return Math.max(0, n - items.length); },
    setTheme(t) { host.dataset.theme = t; },
    setUnlocked(u) { host.classList.toggle('is-unlocked', !!u); },
    celebrate() { host.classList.add('celebrate'); setTimeout(() => host.classList.remove('celebrate'), 6000); },
    onSelect(fn) { selectCb = fn; },
    destroy() { host.replaceChildren(); host.classList.remove('tree-art'); }
  };
  if (interactive) {
    const pick = t => { const g = t.closest?.('.orn'); if (g) selectCb?.(g.dataset.id, g); };
    svg.addEventListener('click', e => pick(e.target));
    svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest?.('.orn'); if (g) { e.preventDefault(); pick(g); } } });
  }
  return api;
}

// گوی‌های تزئینی برای صفحه اصلی (نمونه‌ی تصویری؛ نامه‌ی واقعی نیستند)
export const DEMO_ORNAMENTS = [0, 1, 4, 3, 2, 5, 1, 0, 4, 3, 5, 2].map((kind, i) => ({ id: 'demo' + i, kind, size: (i * 7) % 3 }));
