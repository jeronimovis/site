(function () {
  'use strict';
  var pages = Array.prototype.slice.call(document.querySelectorAll('main > .page'));
  var ids = pages.map(function (p) { return p.id; });
  var crumb = document.getElementById('crumb');
  var bar = document.getElementById('progressBar');
  var menuLinks = Array.prototype.slice.call(document.querySelectorAll('.menu-list a'));

  /* ---------- routing ---------- */
  function pageFor(id) {
    if (!id) return pages[0];
    var el = document.getElementById(id);
    if (!el) return pages[0];
    return el.classList.contains('page') ? el : (el.closest('.page') || pages[0]);
  }
  function show() {
    var id = decodeURIComponent(location.hash.slice(1));
    var page = pageFor(id);
    pages.forEach(function (p) { p.classList.toggle('active', p === page); });
    var title = page.getAttribute('data-title') || '';
    var c = page.getAttribute('data-crumb');
    crumb.textContent = c ? c + ' · ' + title : (page.id === 'cover' ? '' : title);
    document.title = (page.id === 'cover' ? '' : title + ' · ') + 'IELTS Vocabulary and Grammar in Context';
    bar.style.width = (100 * ids.indexOf(page.id) / (ids.length - 1)) + '%';
    menuLinks.forEach(function (a) { a.classList.toggle('current', a.getAttribute('href') === '#' + page.id); });
    document.querySelectorAll('.m-unit').forEach(function (li) {
      var unitId = li.querySelector('a').getAttribute('href').slice(1);
      li.classList.toggle('open', page.id === unitId || page.id.indexOf(unitId + '-') === 0);
    });
    var target = id && id !== page.id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    closeMenu();
  }
  window.addEventListener('hashchange', show);

  /* ---------- menu ---------- */
  var openers = document.querySelectorAll('[data-open-menu]');
  function openMenu() { document.body.classList.add('menu-open'); openers.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); }); }
  function closeMenu() { document.body.classList.remove('menu-open'); openers.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
  openers.forEach(function (b) { b.addEventListener('click', openMenu); });
  document.querySelectorAll('[data-close-menu]').forEach(function (b) { b.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    var active = document.querySelector('.page.active');
    if (!active) return;
    if (e.key === 'ArrowRight') { var n = active.querySelector('.pager .next'); if (n) location.hash = n.getAttribute('href'); }
    if (e.key === 'ArrowLeft') { var p = active.querySelector('.pager .prev'); if (p) location.hash = p.getAttribute('href'); }
  });

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById('themeBtn');
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('ivg-theme', t); } catch (e) {}
    var lbl = themeBtn.querySelector('.lbl');
    if (lbl) lbl.textContent = t === 'dark' ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  themeBtn.addEventListener('click', function () {
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
  setTheme(document.documentElement.getAttribute('data-theme') || 'light');

  /* ---------- exercises ---------- */
  function norm(s) {
    return (s || '').replace(/[’‘]/g, "'").replace(/–/g, '-').replace(/\s+/g, ' ').trim()
      .replace(/^[.,;:!]+|[.,;:!]+$/g, '').trim().toLowerCase();
  }
  function fields(ex) { return Array.prototype.slice.call(ex.querySelectorAll('input.gap[data-answer], select.pick[data-answer]')); }
  function clearMarks(ex) {
    ex.querySelectorAll('.ok, .bad').forEach(function (f) { f.classList.remove('ok', 'bad'); });
    ex.querySelectorAll('.mark').forEach(function (m) { m.remove(); });
    var sc = ex.querySelector('.ex-score'); if (sc) sc.textContent = '';
  }
  function isRight(f) {
    var alts = JSON.parse(f.getAttribute('data-answer') || '[]');
    var v = norm(f.value);
    if (!v) return false;
    return alts.some(function (a) {
      a = norm(a);
      if (v === a) return true;
      // allow answers written without a leading article or with a letter prefix
      return v.replace(/^(the|a|an) /, '') === a.replace(/^(the|a|an) /, '');
    });
  }
  function check(ex) {
    clearMarks(ex);
    var fs = fields(ex), right = 0;
    fs.forEach(function (f) {
      var ok = isRight(f);
      if (ok) right++;
      f.classList.add(ok ? 'ok' : 'bad');
      var m = document.createElement('span');
      m.className = 'mark ' + (ok ? 'ok-m' : 'bad-m');
      m.setAttribute('aria-hidden', 'true');
      m.textContent = ok ? '✓' : '✗';
      f.insertAdjacentElement('afterend', m);
    });
    var sc = ex.querySelector('.ex-score');
    if (sc) sc.textContent = right + ' / ' + fs.length + ' correct';
  }
  function showAnswers(ex) {
    var key = ex.querySelector('.ex-key');
    if (key) { key.hidden = false; }
    fields(ex).forEach(function (f) {
      var alts = JSON.parse(f.getAttribute('data-answer') || '[]');
      if (!alts.length) return;
      if (f.tagName === 'SELECT') {
        var want = norm(alts[0]);
        for (var i = 0; i < f.options.length; i++) { if (norm(f.options[i].value) === want) { f.selectedIndex = i; break; } }
      } else if (!isRight(f)) {
        f.value = alts[0];
      }
    });
    if (ex.getAttribute('data-check')) check(ex);
  }
  function clearEx(ex) {
    clearMarks(ex);
    ex.querySelectorAll('input.gap, textarea').forEach(function (f) { f.value = ''; });
    ex.querySelectorAll('select.pick').forEach(function (f) { f.selectedIndex = 0; });
    ex.querySelectorAll('input.tick').forEach(function (f) { f.checked = false; });
    var key = ex.querySelector('.ex-key'); if (key) key.hidden = true;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var ex = b.closest('.exercise');
    if (!ex) return;
    var act = b.getAttribute('data-act');
    if (act === 'check') check(ex);
    if (act === 'show') showAnswers(ex);
    if (act === 'clear') clearEx(ex);
  });
  // immediate feedback: re-check a field once the exercise has been checked
  document.addEventListener('change', function (e) {
    var f = e.target;
    if (!f.matches || !f.matches('[data-answer]')) return;
    var ex = f.closest('.exercise');
    if (!ex) return;
    if (ex.querySelector('.ex-score') && ex.querySelector('.ex-score').textContent) { check(ex); return; }
    // immediate feedback on the single answer
    var nx = f.nextElementSibling; if (nx && nx.classList.contains('mark')) nx.remove();
    f.classList.remove('ok', 'bad');
    if (!norm(f.value)) return;
    var ok = isRight(f);
    f.classList.add(ok ? 'ok' : 'bad');
    var m = document.createElement('span'); m.className = 'mark ' + (ok ? 'ok-m' : 'bad-m'); m.setAttribute('aria-hidden', 'true'); m.textContent = ok ? '✓' : '✗';
    f.insertAdjacentElement('afterend', m);
  });

  /* ---------- field attributes (kept out of the HTML to keep it small) ---------- */
  document.querySelectorAll('input.gap').forEach(function (f) { f.type = 'text'; f.autocomplete = 'off'; f.spellcheck = false; f.setAttribute('aria-label', 'Your answer'); });
  document.querySelectorAll('select.pick').forEach(function (f) { f.setAttribute('aria-label', 'Choose an option'); });
  document.querySelectorAll('textarea.write').forEach(function (f) { f.placeholder = f.classList.contains('idea') ? 'Write your ideas here (optional).' : 'Write your answer here.'; f.setAttribute('aria-label', 'Your answer'); });
  document.querySelectorAll('textarea.cellnote').forEach(function (f) { f.setAttribute('aria-label', 'Your notes'); });
  document.querySelectorAll('input.tick').forEach(function (f) { f.setAttribute('aria-label', 'Tick when you can do this'); });

  show();
})();
