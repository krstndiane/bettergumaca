// Progressive enhancement only: the site is fully readable without this file.
(function () {
  'use strict';
  var LANGUAGES = ['en', 'fil']; // add new language codes here and in src/i18n.json
  var BASE = window.BQ_BASE || '/';
  var dict = null;
  var lang = 'en';
  var listeners = [];

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  function applyLang() {
    if (!dict) return;
    var d = dict[lang] || dict.en;
    document.documentElement.lang = lang === 'fil' ? 'fil' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { var v = d[el.getAttribute('data-i18n')]; if (v) el.textContent = v; });
    ['placeholder', 'aria-label', 'title'].forEach(function (a) {
      document.querySelectorAll('[data-i18n-' + a + ']').forEach(function (el) { var v = d[el.getAttribute('data-i18n-' + a)]; if (v) el.setAttribute(a, v); });
    });
    listeners.forEach(function (f) { f(); });
  }
  var FALLBACK = { showing: 'Showing', of: 'of', records: 'records' }; // used before i18n.json has loaded
  function T(k) { var d = (dict && (dict[lang] || dict.en)) || {}; return d[k] || FALLBACK[k] || k; }

  function loadDict(cb) {
    if (dict) return cb();
    fetch(BASE + 'assets/i18n.json').then(function (r) { return r.json(); }).then(function (j) { dict = j; cb(); }).catch(function () { /* stay in English */ });
  }
  function setLang(next) { lang = next; store('bq-lang', next); loadDict(applyLang); }

  var toggle = document.querySelector('[data-lang-toggle]');
  if (toggle) toggle.addEventListener('click', function () { setLang(lang === 'en' ? 'fil' : 'en'); });
  var saved = store('bq-lang');
  if (saved && LANGUAGES.indexOf(saved) > -1) lang = saved;
  loadDict(applyLang);

  /* ---- list filtering ---- */
  document.querySelectorAll('[data-filter-root]').forEach(function (root) {
    var input = root.querySelector('[data-filter-input]');
    var selects = Array.prototype.slice.call(root.querySelectorAll('[data-filter-select]'));
    var items = Array.prototype.slice.call(root.querySelectorAll('[data-filter-list] > li'));
    var count = root.querySelector('[data-filter-count]');
    var empty = root.querySelector('[data-filter-empty]');
    function run() {
      var tokens = (input ? input.value : '').toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (li) {
        var ok = tokens.every(function (t) { return (li.getAttribute('data-search') || '').indexOf(t) > -1; });
        selects.forEach(function (s) {
          if (!ok || !s.value) return;
          var raw = li.getAttribute('data-' + s.getAttribute('data-filter-select')) || '';
          if (s.hasAttribute('data-filter-array')) {
            try {
              var values = JSON.parse(raw);
              ok = Array.isArray(values) && values.indexOf(s.value) > -1;
            } catch (e) { ok = false; }
          } else ok = raw === s.value;
        });
        li.hidden = !ok;
        if (ok) shown++;
      });
      if (count) count.textContent = T('showing') + ' ' + shown + ' ' + T('of') + ' ' + items.length;
      if (empty) empty.hidden = shown !== 0;
    }
    if (input) input.addEventListener('input', run);
    selects.forEach(function (s) { s.addEventListener('change', run); });
    listeners.push(run);
    run();
  });

  /* ---- site search ---- */
  var shortSearch = document.querySelector('#s-q, #missing-q');
  if (shortSearch) {
    var fullHint = shortSearch.getAttribute('data-i18n-placeholder');
    var compact = window.matchMedia('(max-width: 36rem)');
    function sizeHint() {
      var key = compact.matches ? 'search_label' : fullHint;
      shortSearch.setAttribute('data-i18n-placeholder', key);
      if (dict) shortSearch.placeholder = T(key);
    }
    compact.addEventListener('change', sizeHint);
    sizeHint();
  }
  var results = document.querySelector('[data-search-results]');
  if (results) {
    var input = document.getElementById('s-q');
    var count = document.querySelector('[data-search-count]');
    var none = document.querySelector('[data-search-none]');
    var index = null;
    var params = new URLSearchParams(location.search);
    if (input) input.value = params.get('q') || '';
    function render() {
      var q = (input.value || '').toLowerCase().trim();
      results.textContent = '';
      none.hidden = true;
      if (!index || !q) { count.textContent = ''; return; }
      var tokens = q.split(/\s+/);
      var hits = index.map(function (r) {
        var title = r.t.toLowerCase(), score = 0;
        for (var i = 0; i < tokens.length; i++) {
          var inT = title.indexOf(tokens[i]) > -1, inX = r.x.indexOf(tokens[i]) > -1;
          if (!inT && !inX) return null;
          score += inT ? 3 : 1;
        }
        return { r: r, score: score };
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
      hits.forEach(function (h) {
        var li = document.createElement('li');
        var kind = document.createElement('span'); kind.className = 'kind';
        var kindKeys = { 'Barangay': 'barangay', 'Page': 'kind_page', 'Service': 'kind_service', 'Office': 'kind_office', 'Official': 'kind_official', 'Project': 'kind_project', 'Hotline': 'kind_hotline', 'Transparency category': 'kind_transparency', 'Document': 'kind_document', 'Ordinance': 'issuance_ordinance', 'Resolution': 'issuance_resolution' };
        kind.textContent = dict ? T(kindKeys[h.r.k] || h.r.k) : h.r.k;
        var a = document.createElement('a'); a.href = BASE + h.r.u; a.textContent = h.r.t;
        li.appendChild(kind); li.appendChild(a); results.appendChild(li);
      });
      count.textContent = hits.length + ' ' + T('records');
      none.hidden = hits.length !== 0;
    }
    fetch(BASE + 'search-index.json').then(function (r) { return r.json(); }).then(function (j) { index = j; render(); }).catch(function () { count.textContent = T('search_error'); });
    input.addEventListener('input', function () {
      var u = new URL(location.href); if (input.value) u.searchParams.set('q', input.value); else u.searchParams.delete('q');
      history.replaceState(null, '', u); render();
    });
    listeners.push(render);
  }
})();
