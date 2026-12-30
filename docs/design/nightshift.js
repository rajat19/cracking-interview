// Night Shift prototype helpers: masthead, theme, data, demo progress. Classic script so the masthead exists before first paint.
(() => {
  const root = document.documentElement;
  root.dataset.theme = localStorage.getItem('ci.theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

  const head = document.querySelector('header.masthead');
  const page = head?.dataset.page;
  const cats = [['dsa', 'DSA'], ['sd', 'System Design'], ['ood', 'OOD'], ['dp', 'Design Patterns'], ['beh', 'Behavioral']];
  const protos = [['sky', 'constellation.html', 'Sky'], ['problem', 'problem.html', 'Problem'], ['metro', 'metro.html', 'Blind 75']];
  if (head) head.innerHTML = `
    <a class="wordmark" href="index.html">cracking<b>/</b>interview<span class="caret" aria-hidden="true"></span></a>
    <ul class="cats" aria-label="Categories">${cats.map(([id, name]) =>
      `<li><a href="constellation.html" style="--c:var(--${id})" ${id === 'dsa' ? 'aria-current="page"' : ''}>${name}</a></li>`).join('')}</ul>
    <span class="spacer"></span>
    <nav class="protos" aria-label="Prototypes">${protos.map(([id, href, name]) =>
      `<a href="${href}" ${id === page ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
    <span class="search-faux" aria-hidden="true">Find a problem, pattern, company <kbd>⌘K</kbd></span>
    <button class="btn" id="theme" aria-label="Switch to day shift (light theme)"><span aria-hidden="true">◐</span></button>`;

  const themeBtn = document.getElementById('theme');
  const label = () => themeBtn && themeBtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to day shift (light theme)' : 'Switch to night shift (dark theme)');
  label();
  themeBtn?.addEventListener('click', e => {
    const flip = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('ci.theme', root.dataset.theme); label(); };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return flip();
    root.style.setProperty('--vx', e.clientX + 'px');
    root.style.setProperty('--vy', e.clientY + 'px');
    root.classList.add('theme-anim');
    document.startViewTransition(flip).finished.finally(() => root.classList.remove('theme-anim')).catch(console.error);
  });

  // Seeded randomness so demo progress and layouts are stable across reloads.
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // Progress: { [id]: 'solved' | 'due' }. Demo-seeded on first visit; shared by all prototypes.
  const KEY = 'ci.proto.progress.v0';
  const seed = problems => Object.fromEntries(problems.flatMap(p => {
    const r = rng(hash(p.id));
    const solved = r() < { easy: .66, medium: .44, hard: .24 }[p.difficulty];
    return solved ? [[p.id, r() < .17 ? 'due' : 'solved']] : [];
  }));
  const progress = {
    map: {},
    load(problems) { this.map = JSON.parse(localStorage.getItem(KEY) || 'null') || seed(problems); this.save(); return this.map; },
    save() { localStorage.setItem(KEY, JSON.stringify(this.map)); },
    set(id, status) { if (status) this.map[id] = status; else delete this.map[id]; this.save(); dispatchEvent(new CustomEvent('progress', { detail: { id, status } })); },
    reset(problems) { localStorage.removeItem(KEY); this.load(problems); dispatchEvent(new CustomEvent('progress', { detail: {} })); },
    clear() { this.map = {}; this.save(); dispatchEvent(new CustomEvent('progress', { detail: {} })); },
  };

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mag = d => { const n = { easy: 1, medium: 2, hard: 3 }[d]; return `<span class="mag" title="Difficulty: ${d}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}${d}</span>`; };

  window.NS = { hash, rng, progress, reducedMotion, esc, mag, data: fetch('data/dsa.json').then(r => r.json()) };
})();
