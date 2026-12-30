// Renders a token sheet from window.SHEET. Each direction's page supplies the tokens and a CSS skin; the markup is shared so the three compare like for like.
(() => {
  const S = window.SHEET;
  const $ = id => document.getElementById(id);
  const lum = hex => hex.match(/\w\w/g).map(x => Number.parseInt(x, 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

  // Theme variables for both palettes, plus the page's own toggle.
  const vars = t => Object.entries(S.colors[t]).map(([k, v]) => `--${k}:${v}`).join(';');
  document.head.insertAdjacentHTML('beforeend', `<style>.t-light{${vars('light')};color-scheme:light}.t-dark{${vars('dark')};color-scheme:dark}</style>`);
  const root = document.documentElement;
  const setTheme = t => { root.classList.remove('t-light', 't-dark'); root.classList.add('t-' + t); root.dataset.theme = t; localStorage.setItem(`sheet.${S.id}`, t); $('theme')?.setAttribute('aria-label', `Showing ${t} theme. Switch to ${t === 'dark' ? 'light' : 'dark'}`); };
  setTheme(localStorage.getItem(`sheet.${S.id}`) || S.defaultTheme);
  $('theme')?.addEventListener('click', () => {
    const next = root.classList.contains('t-dark') ? 'light' : 'dark';
    document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches ? document.startViewTransition(() => setTheme(next)) : setTheme(next);
  });

  // Colour: both themes side by side, every swatch labelled, then the contrast checks that matter.
  $('colors').innerHTML = ['light', 'dark'].map(t => `
    <div class="palette t-${t}" aria-labelledby="pal-${t}">
      <h3 id="pal-${t}">${S.themeNames[t]}</h3>
      ${S.groups.map(([name, keys]) => `<h4>${name}</h4><ul class="swatches">${keys.map(k => `
        <li><span class="chip-swatch" style="background:var(--${k})"></span><span class="tk">--${k}</span><code>${S.colors[t][k]}</code></li>`).join('')}</ul>`).join('')}
      <h4>Contrast checks · WCAG 2.2 AA</h4>
      <table class="checks"><thead><tr><th scope="col">Foreground</th><th scope="col">on</th><th scope="col">Ratio</th><th scope="col">Needs</th><th scope="col">Result</th></tr></thead><tbody>
      ${S.checks.map(([fg, bg, kind = 'text']) => {
        const r = ratio(S.colors[t][fg], S.colors[t][bg]), need = kind === 'text' ? 4.5 : 3, ok = r >= need;
        return `<tr><td><span class="dot" style="background:var(--${fg})"></span>${fg}</td><td>${bg}</td><td>${r.toFixed(2)}:1</td><td>${need}:1 ${kind}</td><td class="${ok ? 'pass' : 'fail'}">${ok ? 'Pass' : 'Fail'}</td></tr>`;
      }).join('')}</tbody></table>
    </div>`).join('');

  $('type').innerHTML = S.type.map(([name, family, size, lh, weight, sample, extra = '']) => `
    <div class="type-row"><div class="type-meta"><span class="tk">${name}</span><code>${size}/${lh} · ${weight}</code><code>${family.split(',')[0].replace(/'/g, '')}</code></div>
    <div class="type-sample" style="font-family:${family};font-size:${size}px;line-height:${lh};font-weight:${weight};${extra}">${sample}</div></div>`).join('');

  $('space').innerHTML = S.space.map((v, i) => `<li><span class="tk">space-${i + 1}</span><span class="bar-s" style="width:${v}px"></span><code>${v}px</code></li>`).join('');
  $('radius').innerHTML = S.radius.map(([name, v, use]) => `<li><span class="box-r" style="border-radius:${v}px"></span><span class="tk">${name}</span><code>${v === 999 ? 'pill' : v + 'px'}</code><small>${use}</small></li>`).join('');

  // Motion: hover or focus a row to replay it.
  $('motion').innerHTML = S.motion.map(([name, ms, ease, use]) => `
    <li tabindex="0" style="--ms:${ms}ms;--ease:${ease}"><span class="tk">${name}</span><code>${ms}ms · ${ease}</code><small>${use}</small><span class="track-m"><span class="ball"></span></span></li>`).join('');
  const replay = li => { li.classList.remove('go'); void li.offsetWidth; li.classList.add('go'); };
  $('motion').addEventListener('pointerover', e => { const li = e.target.closest('li'); if (li && !li.dataset.hot) { li.dataset.hot = 1; replay(li); setTimeout(() => delete li.dataset.hot, 400); } });
  $('motion').addEventListener('focusin', e => replay(e.target.closest('li')));

  // Specimen: the same components, skinned by each direction.
  const cats = [['dsa', 'DSA'], ['sd', 'System Design'], ['ood', 'OOD'], ['dp', 'Design Patterns'], ['beh', 'Behavioral']];
  $('specimen').innerHTML = `
    <nav class="spec-cats" aria-label="Category specimen">${cats.map(([k, n], i) => `<a href="#" style="--c:var(--${k})" ${i === 0 ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
    <div class="spec-grid">
      <article class="spec-card" style="--c:var(--dsa)">
        <p class="spec-kicker">Sliding Window · LC 76</p>
        <h3 class="spec-title">Minimum Window Substring</h3>
        <p class="spec-meta"><span class="spec-diff">Hard</span><span class="spec-tag">hash-table</span><span class="spec-tag">sliding-window</span><span class="spec-tag">string</span></p>
        <p class="spec-body">Return the smallest window of <code>s</code> that contains every character of <code>t</code>, duplicates included.</p>
        <div class="spec-cost"><span>time <b>O(n+m)</b></span><span>space <b>O(n+m)</b></span></div>
        <div class="spec-acts"><button class="spec-btn primary">Open problem</button><button class="spec-btn">Mark solved</button></div>
      </article>
      <div class="spec-side">
        <ul class="spec-list" aria-label="Problem list specimen">
          <li class="solved"><span class="st" aria-hidden="true"></span>Two Sum<span class="d">easy</span></li>
          <li class="due"><span class="st" aria-hidden="true"></span>Coin Change<span class="d">medium · review</span></li>
          <li><span class="st" aria-hidden="true"></span>Word Ladder<span class="d">hard</span></li>
        </ul>
        <pre class="spec-code" aria-label="Code specimen"><span class="kw">while</span> missing == <span class="num">0</span>:
    best = <span class="fn">min</span>(best, (r - l + <span class="num">1</span>, l))
    <span class="com"># shrink from the left</span>
    l += <span class="num">1</span></pre>
      </div>
    </div>`;
})();
