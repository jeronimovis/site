/* Small runtime: loads the bundled data, computes derived tables, draws charts, handles the theme switch. */
(function () {
  const D = window.EF_DATA || {};
  const calcs = {};
  const cache = {};
  const draws = [];

  function data(id) {
    if (D[id]) return {status: 'ok', data: D[id]};
    if (calcs[id]) {
      if (!(id in cache)) {
        try {
          cache[id] = calcs[id].fn(...calcs[id].inputs.map((i) => data(i).data));
        } catch (e) {
          console.error(e);
          return {status: 'error', data: null};
        }
      }
      return {status: 'ok', data: cache[id]};
    }
    return {status: 'missing', data: []};
  }

  function runOne(name, fn) {
    document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
      try { fn(el); } catch (e) { console.error(name, e); }
    });
  }

  window.dash = {
    colors: ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'],
    data,
    calc(id, spec) { calcs[id] = spec; },
    draw(name, fn) { draws.push([name, fn]); runOne(name, fn); },
  };

  let lastW = window.innerWidth;
  let t;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (Math.abs(window.innerWidth - lastW) < 4) return;
      lastW = window.innerWidth;
      draws.forEach(([n, f]) => runOne(n, f));
    }, 150);
  });

  /* theme switch: auto (default) / light / dark */
  const KEY = 'ef-theme';
  function apply(mode) {
    if (mode === 'light' || mode === 'dark') document.documentElement.setAttribute('data-theme', mode);
    else document.documentElement.removeAttribute('data-theme');
    document.querySelectorAll('.ef-theme button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }
  let saved = 'auto';
  try { saved = localStorage.getItem(KEY) || 'auto'; } catch (e) { /* storage unavailable */ }
  apply(saved);
  document.querySelectorAll('.ef-theme button').forEach((b) => {
    b.addEventListener('click', () => {
      apply(b.dataset.mode);
      try { localStorage.setItem(KEY, b.dataset.mode); } catch (e) { /* storage unavailable */ }
    });
  });
})();
