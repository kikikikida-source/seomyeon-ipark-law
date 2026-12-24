/* ══════════════════════════════════════════════════════════════════════════
   서면아이파크 관리규약 법전 · 독립 웹앱 (seomyeon-ipark-law)
   - 데이터: data/smip-law.json
     관리규약 106조 + 부칙 + 별표·별지, 공동주택관리법 104조, 시행령 124조,
     부산시 관리규약 준칙 106조, 주택관리업자 및 사업자 선정지침 42조,
     대조 체크 53항목 · 판례 37건 · FAQ 52개 · 회의자료 자동 진단(100% 브라우저)
   - 라이트/다크 · 글자 크기 3단계 · 북마크 · 딥링크(?doc=b27, ?chk=, ?case=) · PWA
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__smipLawApp) return;
  window.__smipLawApp = 1;

  var DATA_VER = '101';
  var APP_TITLE = '서면아이파크 관리규약 법전';
  var D = document, W = window;
  var DATA = null, LOADING = null, FAILED = false;

  var BY = {}, CHECK_BY_ID = {}, PREC_BY_ID = {}, FAQ_BY_Q = {};
  var LISTS = { b: [], l: [], d: [], j: [], g: [] };
  var ALL_LIST = [], TOPICS = [], CHAPTERS = [], J_CHAPTERS = [];
  var CHECK_BY_DOC = {}, PREC_BY_CHECK = {}, CHECK_CATS = [];
  var VERDICTS = ['위배 위험', '절차 보완', '법 우선', '조건부', '적합 주의'];
  var VCLS = { '위배 위험': 'gap', '절차 보완': 'warn', '법 우선': 'law', '조건부': 'cond', '적합 주의': 'ok', '쟁점 점검': 'law' };
  var VORD = { '위배 위험': 0, '법 우선': 1, '절차 보완': 2, '조건부': 3, '적합 주의': 4, '쟁점 점검': 5 };
  var DOCS = {
    b: { p: 'b', label: '관리규약', short: '관리규약', badge: 'b-c', full: '서면아이파크 관리규약' },
    l: { p: 'l', label: '공동주택관리법', short: '관리법', badge: 'b-l', full: '공동주택관리법' },
    d: { p: 'd', label: '시행령', short: '시행령', badge: 'b-d', full: '공동주택관리법 시행령' },
    j: { p: 'j', label: '부산시 준칙', short: '준칙', badge: 'b-o', full: '부산광역시 공동주택 관리규약 준칙' },
    g: { p: 'g', label: '선정지침', short: '선정지침', badge: 'b-chk', full: '주택관리업자 및 사업자 선정지침' }
  };
  var DOC_ORDER = ['b', 'l', 'd', 'j', 'g'];

  var S = {
    tab: 'home', q: '', homeTag: null, homeSub: null,
    searchType: 'all',
    bylaw: { chapter: '전체', tag: '전체', closedCh: {}, showAdd: false, showApp: false },
    laws: { cat: 'all', tag: '전체', closedCh: {} },
    checks: { seg: 'check', cat: '전체', verdict: '전체', open: {}, openPrec: {}, openCase: {} },
    review: { text: '', fileName: '', result: null, busy: false, note: '', pfFilter: 'all', showInput: false, pdf: null, preview: null, pageIdx: 0, viewer: null },
    detail: null, detailQuery: '',
    scroll: { home: 0, bylaw: 0, laws: 0, checks: 0, review: 0 },
    bm: [], fs: 0, theme: 'light', installed: false, faqOpen: false,
    faqCat: '전체', faqQ: '', recent: [], bmMemo: {}, recentQ: []
  };
  var toastTimer = null;
  var FOLD_CHEV = '<svg class="fold-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.8 9.2L12 15.4l6.2-6.2"/></svg>';
  var JUMP_CHEV = '<svg class="jump-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.8 9.2L12 15.4l6.2-6.2"/></svg>';
  var POPULAR_Q = ['장기수선충당금', '재계약', '해임', '회의록', '수의계약', '외부회계감사'];
  var FAQ_PREVIEW_CATS = ['장기수선', '사업자선정', '동별대표자', '관리비·회계'];

  /* ── 유틸 ─────────────────────────────────────── */
  var ESCMAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESCMAP[c]; }); }
  function reEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function arr(x) { return Array.isArray(x) ? x : (x ? [x] : []); }
  function termsOf(q) {
    var raw = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), out = [];
    raw.forEach(function (t) { if (out.indexOf(t) === -1) out.push(t); });
    return out.slice(0, 6);
  }
  /* ── 초성(자음) 검색 유틸 ───────────────────── */
  var CHOSUNG = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  function toChosung(str) {
    var s = String(str == null ? '' : str), out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) out += CHOSUNG[Math.floor((c - 0xAC00) / 588)];
      else out += s.charAt(i);
    }
    return out;
  }
  function isChosungQuery(q) {
    var c = String(q == null ? '' : q).replace(/\s+/g, '');
    return c.length > 0 && /^[\u3131-\u314E]+$/.test(c);
  }
  function allChosungTerms(terms) {
    if (!terms || !terms.length) return false;
    for (var i = 0; i < terms.length; i++) if (!isChosungQuery(terms[i])) return false;
    return true;
  }
  function choNorm(str) {
    var raw = String(str == null ? '' : str).toLowerCase();
    var cho = toChosung(raw), s = '', map = [];
    for (var i = 0; i < cho.length; i++) {
      if (/\s/.test(cho.charAt(i))) continue;
      s += cho.charAt(i); map.push(i);
    }
    return { s: s, map: map, raw: raw };
  }
  function hl(raw, terms) {
    raw = String(raw == null ? '' : raw);
    if (!terms || !terms.length) return esc(raw);
    if (allChosungTerms(terms)) return choHl(raw, terms);
    var re = new RegExp('(' + terms.slice().sort(function (a, b) { return b.length - a.length; }).map(reEsc).join('|') + ')', 'gi');
    var out = '', last = 0, m;
    while ((m = re.exec(raw))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      out += esc(raw.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    return out + esc(raw.slice(last));
  }
  function choHl(raw, terms) {
    raw = String(raw == null ? '' : raw);
    var cq = terms.join('').replace(/\s+/g, '');
    if (!cq) return esc(raw);
    var n = choNorm(raw), out = '', last = 0, from = 0, p;
    while ((p = n.s.indexOf(cq, from)) !== -1) {
      var a = n.map[p], b = n.map[p + cq.length - 1] + 1;
      out += esc(raw.slice(last, a)) + '<mark>' + esc(raw.slice(a, b)) + '</mark>';
      last = b; from = p + cq.length;
    }
    return out + esc(raw.slice(last));
  }
  function matchAll(hay, terms) { for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) === -1) return false; return true; }
  function chapNum(s) { var m = String(s || '').match(/제\s*(\d+)\s*장/); return m ? +m[1] : (String(s) === '부칙' ? 999 : 998); }
  function clipTx(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? (s.slice(0, n - 1).trim() + '…') : s; }
  function firstSent(s) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); var m = s.match(/^(.+?[.!?。])(?:\s|$)/); return m ? m[1] : s; }
  function prettyNo(t) { t = String(t); return t.indexOf('의') !== -1 ? ('제' + t.replace('의', '조의')) : ('제' + t + '조'); }
  function docNoText(it) { return it.p === 'ba' ? ('부칙 ' + prettyNo(it.t)) : prettyNo(it.t); }
  function docLabel(it) { return (it.p === 'ba' ? '관리규약 부칙' : DOCS[it.p].short) + ' ' + docNoText(it); }
  function numVal(it) { var m = String(it.t).match(/^(\d+)(?:의(\d+))?$/); return m ? (+m[1]) * 100 + (m[2] ? +m[2] : 0) : 99999; }
  function tok(no) {
    var s = String(no).replace(/^(영|조례|지침|지)\s*/, '').replace(/^제\s*/, '').replace(/조/g, '').replace(/\s+/g, '');
    var m = s.match(/^(\d+)(?:의(\d+))?$/);
    return m ? (m[1] + (m[2] ? '의' + m[2] : '')) : s;
  }

  /* ── 초성 색인 ────────────────────────────────── */
  var CHO_CACHE = {};
  function choFields(it) {
    var c = CHO_CACHE[it.key];
    if (c) return c;
    var a = it.a;
    c = {
      title: choNorm(a.title || '').s,
      kw: choNorm(a.kw || '').s,
      chapter: choNorm(a.chapter || '').s,
      text: choNorm(a.text || '')
    };
    CHO_CACHE[it.key] = c; return c;
  }
  function choScore(it, cq) {
    var c = choFields(it);
    if (c.title.indexOf(cq) !== -1) return 12;
    if (c.kw.indexOf(cq) !== -1) return 8;
    if (c.chapter.indexOf(cq) !== -1) return 5;
    if (c.text.s.indexOf(cq) !== -1) return 2;
    return -1;
  }
  function choBodySnip(it, cq) {
    var c = choFields(it), p = c.text.s.indexOf(cq);
    if (p === -1) return { hit: false, raw: clipTx(it.a.summary || firstSent(it.a.text), 90) };
    var raw = String(it.a.text || '');
    var a = c.text.map[p], b = c.text.map[p + cq.length - 1] + 1;
    var st = Math.max(0, a - 26), en = Math.min(raw.length, b + 64);
    var snip = (st > 0 ? '…' : '') + raw.slice(st, en).replace(/\s+/g, ' ') + (en < raw.length ? '…' : '');
    return { hit: true, raw: snip };
  }

  function toast(msg) {
    var el = D.getElementById('toast');
    if (!el) return;
    el.textContent = msg; el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 1900);
  }
  function legacyCopy(text) {
    try {
      var ta = D.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      D.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = D.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* ── 데이터 색인 ──────────────────────────────── */
  function indexData(d) {
    DATA = d; BY = {}; CHECK_BY_ID = {}; PREC_BY_ID = {}; CHECK_BY_DOC = {}; PREC_BY_CHECK = {}; CHO_CACHE = {};
    LISTS = { b: [], l: [], d: [], j: [], g: [] };
    (d.bylaw || []).forEach(function (a) {
      var it = { key: 'b' + tok(a.no), p: 'b', a: a, t: tok(a.no) };
      LISTS.b.push(it); BY[it.key] = it;
    });
    (d.bylawAddenda || []).forEach(function (a, i) {
      var it = { key: 'ba' + (i + 1), p: 'ba', a: a, t: String(i + 1) };
      BY[it.key] = it;
    });
    (d.law || []).forEach(function (a) { var it = { key: 'l' + tok(a.no), p: 'l', a: a, t: tok(a.no) }; LISTS.l.push(it); BY[it.key] = it; });
    (d.decrees || []).forEach(function (a) { var it = { key: 'd' + tok(a.no), p: 'd', a: a, t: tok(a.no) }; LISTS.d.push(it); BY[it.key] = it; });
    (d.junchik || []).forEach(function (a) { var it = { key: 'j' + tok(a.no), p: 'j', a: a, t: tok(a.no) }; LISTS.j.push(it); BY[it.key] = it; });
    (d.guideline || []).forEach(function (a) { var it = { key: 'g' + tok(a.no), p: 'g', a: a, t: tok(a.no) }; LISTS.g.push(it); BY[it.key] = it; });
    ALL_LIST = LISTS.b.concat(LISTS.l, LISTS.d, LISTS.j, LISTS.g);

    CHAPTERS = []; LISTS.b.forEach(function (it) { if (it.a.chapter && CHAPTERS.indexOf(it.a.chapter) === -1) CHAPTERS.push(it.a.chapter); });
    J_CHAPTERS = []; LISTS.j.forEach(function (it) { if (it.a.chapter && J_CHAPTERS.indexOf(it.a.chapter) === -1) J_CHAPTERS.push(it.a.chapter); });
    TOPICS = ((d.meta && d.meta.filters) || []).filter(function (t) { return t !== '전체'; });

    (d.checks || []).forEach(function (c) {
      CHECK_BY_ID[c.id] = c;
      if (CHECK_CATS.indexOf(c.cat) === -1) CHECK_CATS.push(c.cat);
      arr(c.bylaw).forEach(function (b) { (CHECK_BY_DOC['b' + b] = CHECK_BY_DOC['b' + b] || []).push(c); });
      arr(c.law).forEach(function (k) {
        (CHECK_BY_DOC[k] = CHECK_BY_DOC[k] || []).push(c);
        if (k.charAt(0) === 'j') { var bk = 'b' + k.slice(1); if (BY[bk]) (CHECK_BY_DOC[bk] = CHECK_BY_DOC[bk] || []).push(c); }
      });
    });
    (d.precedents || []).forEach(function (p) {
      PREC_BY_ID[p.id] = p;
      arr(p.refs).forEach(function (k) { var it = BY[k]; if (it) (it.precedents = it.precedents || []).push(p); });
    });
    (d.checks || []).forEach(function (c) {
      (c.precedents || []).forEach(function (pid) { if (PREC_BY_ID[pid]) (PREC_BY_CHECK[pid] = PREC_BY_CHECK[pid] || []).push(c); });
    });
    (d.faq || []).forEach(function (f) { FAQ_BY_Q[f.q] = f; });
  }
  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (LOADING) return LOADING;
    LOADING = fetch('data/smip-law.json?v=' + DATA_VER)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { indexData(d); return d; })
      .catch(function (e) { FAILED = true; LOADING = null; throw e; });
    return LOADING;
  }

  /* ── 저장(북마크·최근·설정) ───────────────────── */
  function lsGet(k, def) { try { var v = localStorage.getItem('smip:' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem('smip:' + k, JSON.stringify(v)); } catch (e) {} }
  function getBm() { S.bm = arr(lsGet('bm', [])); }
  function saveBm() { lsSet('bm', S.bm); }
  function toggleBm(key) {
    var i = S.bm.indexOf(key);
    if (i === -1) { S.bm.unshift(key); toast('북마크에 저장했어요'); } else { S.bm.splice(i, 1); toast('북마크에서 뺐어요'); }
    saveBm();
  }
  function getRecent() { S.recent = arr(lsGet('recent', [])); }
  function saveRecent() { lsSet('recent', S.recent.slice(0, 20)); }
  function markRecent(key) {
    S.recent = S.recent.filter(function (x) { return x.k !== key; });
    S.recent.unshift({ k: key, t: Date.now() }); saveRecent();
  }
  function getMemos() { S.bmMemo = lsGet('memo', {}) || {}; }
  function setBmMemo(key, memo) { S.bmMemo[key] = memo; lsSet('memo', S.bmMemo); }
  function getRecentQ() { S.recentQ = arr(lsGet('rq', [])); }
  function addRecentQ(q) { q = String(q || '').trim(); if (!q) return; S.recentQ = [q].concat(S.recentQ.filter(function (x) { return x !== q; })).slice(0, 8); lsSet('rq', S.recentQ); }
  function removeRecentQ(q) { S.recentQ = S.recentQ.filter(function (x) { return x !== q; }); lsSet('rq', S.recentQ); }
  function getFs() { S.fs = +(lsGet('fs', 0)) || 0; }
  function applyFs(n) { S.fs = n; D.documentElement.setAttribute('data-fs', String(n)); lsSet('fs', n); updateFsBtn(); }
  function updateFsBtn() {
    var b = D.getElementById('fsBtn'); if (!b) return;
    b.setAttribute('aria-label', ['글자 크기: 보통. 누르면 크게', '글자 크기: 크게. 누르면 아주 크게', '글자 크기: 아주 크게. 누르면 보통'][S.fs] || '글자 크기');
    Array.prototype.forEach.call(b.querySelectorAll('.fsdots i'), function (d, i) { d.style.opacity = i <= S.fs ? '1' : '.28'; });
  }
  function cycleFs() { applyFs((S.fs + 1) % 3); toast(['글자 크기 보통', '글자 크기 크게', '글자 크기 아주 크게'][S.fs]); }
  function applyTheme(t) {
    S.theme = t; D.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('smip:theme', t); } catch (e) {}
    var m = D.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'dark' ? '#000000' : '#F2F2F7');
    updateThemeBtn();
  }
  function updateThemeBtn() {
    var b = D.getElementById('themeBtn'); if (!b) return;
    var dark = S.theme === 'dark';
    b.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
    b.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.1"/><path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M18.2 5.8l-1.5 1.5M7.3 16.7l-1.5 1.5"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 14.2A7.7 7.7 0 0 1 9.8 4.6a7.7 7.7 0 1 0 9.6 9.6z"/></svg>';
  }
  function toggleTheme() { applyTheme(S.theme === 'dark' ? 'light' : 'dark'); }

  /* ── PWA 설치 ─────────────────────────────────── */
  var installEvt = null;
  function isStandaloneNow() { return (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function installEnv() {
    var ua = navigator.userAgent || '';
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isAnd = /Android/i.test(ua);
    var isKakao = /KAKAOTALK/i.test(ua);
    var isInApp = /FBAN|FBAV|Instagram|NAVER\(inapp|Line\//i.test(ua);
    var isSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    return { isIOS: isIOS, isAnd: isAnd, isKakao: isKakao, isInApp: isInApp, isSafari: isSafari };
  }
  function syncInstallUI() {
    var b = D.getElementById('installBtn'); if (!b) return;
    b.hidden = isStandaloneNow();
  }
  function startInstall() {
    if (isStandaloneNow()) { toast('이미 앱으로 설치되어 있어요'); return; }
    if (installEvt) { installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; }).catch(function () {}); return; }
    openInstallSheet();
  }
  function installUrl() { return location.origin + location.pathname; }
  function installSheetHtml(env) {
    var steps = [];
    if (env.isIOS && env.isSafari) steps = ['하단의 <b>공유</b> 버튼을 누릅니다', '<b>홈 화면에 추가</b>를 선택합니다', '오른쪽 위 <b>추가</b>를 누르면 설치 완료'];
    else if (env.isIOS) steps = ['이 페이지를 <b>Safari</b>로 엽니다', '하단 <b>공유</b> → <b>홈 화면에 추가</b>', '오른쪽 위 <b>추가</b>를 누릅니다'];
    else if (env.isAnd) steps = ['브라우저 메뉴(⋮)를 누릅니다', '<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 선택합니다', '<b>설치</b>를 누르면 완료'];
    else steps = ['브라우저 주소창의 설치 아이콘이나 메뉴의 <b>앱 설치</b>를 누릅니다'];
    return '<div class="sheet-grab" aria-hidden="true"></div>' +
      '<div class="sheet-head"><h2 id="installSheetTitle">앱으로 설치하기</h2><button type="button" class="sheet-close" data-install-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4"/></svg></button></div>' +
      '<p class="sheet-lead">홈 화면에 추가하면 앱처럼 열리고 오프라인에서도 조문을 볼 수 있어요.</p>' +
      (env.isKakao || env.isInApp ? '<div class="sheet-em">지금은 카카오톡·앱 내 브라우저예요. 오른쪽 위 <b>다른 브라우저로 열기</b>를 누르세요.</div>' : '') +
      '<ol class="sheet-steps">' + steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
      '<div class="sheet-actions"><button type="button" class="sheet-btn primary" data-copy-url>주소 복사</button>' +
      ((env.isKakao || env.isInApp) && env.isAnd ? '<button type="button" class="sheet-btn" data-open-browser>다른 브라우저로 열기</button>' : '') +
      '</div><p class="sheet-note">주소: ' + esc(installUrl()) + '</p>';
  }
  var installLastFocus = null;
  function openInstallSheet() {
    var el = D.getElementById('installSheet'); if (!el) return;
    var dlg = el.querySelector('.sheet'); if (!dlg) return;
    installLastFocus = D.activeElement;
    dlg.innerHTML = installSheetHtml(installEnv());
    el.hidden = false; void el.offsetWidth; el.classList.add('open');
    D.documentElement.classList.add('sheet-open');
    try { dlg.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeInstallSheet() {
    var el = D.getElementById('installSheet'); if (!el || el.hidden) return;
    el.classList.remove('open');
    var js = D.getElementById('jumpSheet'); if (!js || js.hidden) D.documentElement.classList.remove('sheet-open');
    setTimeout(function () { if (!el.classList.contains('open')) el.hidden = true; }, 260);
    var lf = installLastFocus; installLastFocus = null;
    if (lf && lf.focus && D.contains(lf)) { try { lf.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ── 본문 줄바꿈·인라인 조문 링크 ──────────────── */
  function parseLines(text) {
    var s = String(text || '').replace(/\r/g, '');
    var hold = [];
    s = s.replace(/<([^<>\n]{1,240})>/g, function (m, b) { hold.push(m); return '\u0001' + (hold.length - 1) + '\u0002'; });
    s = s.replace(/\s*(\u2460|\u2461|\u2462|\u2463|\u2464|\u2465|\u2466|\u2467|\u2468|\u2469|\u246A|\u246B|\u246C|\u246D|\u246E|\u246F|\u2470|\u2471|\u2472|\u2473)/g, '\n$1');
    s = s.replace(/\s+(제\s?\d+\s?조(?:의\s?\d+)?\s*(?:\([^)]{1,24}\))?\s*[①-⑮])/g, '\n$1');
    s = s.replace(/\s+(\d+\.\s)/g, '\n$1');
    s = s.replace(/\s+([가-하]\.\s)/g, '\n$1');
    var out = [];
    s.split(/\n+/).forEach(function (l) {
      l = l.replace(/^\s+/, '').trim();
      l = l.replace(/\u0001(\d+)\u0002/g, function (m, i) { return hold[+i] || ''; });
      if (l) out.push(l);
    });
    return out;
  }
  function amdtagHtml(kind, body) {
    var dates = [], re = /(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\./g, m;
    while ((m = re.exec(body || ''))) dates.push(m[1] + '.' + (+m[2]) + '.' + (+m[3]) + '.');
    var lab = kind + (dates.length ? ' ' + dates[dates.length - 1] + (dates.length > 1 ? ' 외 ' + (dates.length - 1) : '') : '');
    return '<span class="amdtag" title="' + esc('<' + kind + (body || '') + '>') + '">' + esc(lab) + '</span>';
  }
  function txHtml(raw, terms, it) {
    var out = '', last = 0, re = /<(개정|신설|삭제|추가)([^<>]*)>/g, m;
    function seg(t) { return (terms && terms.length) ? hl(t, terms) : refLinkHtml(t, terms, it); }
    while ((m = re.exec(raw))) {
      if (m.index > last) out += seg(raw.slice(last, m.index));
      out += amdtagHtml(m[1], m[2]);
      last = m.index + m[0].length;
    }
    if (last < raw.length) out += seg(raw.slice(last));
    return out;
  }
  function refTarget(docP, prefix, noStr) {
    var t = tok(noStr);
    if (prefix === '영' || prefix === '시행령') return BY['d' + t] ? 'd' + t : '';
    if (prefix === '지침' || prefix === '지') return BY['g' + t] ? 'g' + t : '';
    if (prefix === '규약') return BY['b' + t] ? 'b' + t : '';
    var k = docP + t;
    if (BY[k]) return k;
    if (docP !== 'b' && BY['b' + t] && prefix === '') {
      // 시행령·준칙 등에서 '제N조'가 규약 조문을 가리킬 때는 같은 문서를 우선하므로 도달하지 않음
      return k;
    }
    return '';
  }
  function refLinkHtml(text, terms, it) {
    var re = /(영|시행령|지침|규약)?\s*제\s?(\d+)\s?조(?:의\s?(\d+))?/g;
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      var prefix = m[1] || '';
      var noStr = m[2] + (m[3] ? '의' + m[3] : '');
      var isBracket = /\(/.test(text.charAt(m.index + m[0].length));
      var target = refTarget(it && it.p, prefix, noStr);
      if (!target && !prefix) target = refTarget(it && it.p, '', noStr);
      if (isBracket || !target) {
        continue;
      }
      out += (terms && terms.length ? hl(text.slice(last, m.index), terms) : esc(text.slice(last, m.index)));
      var lab = (prefix ? prefix + ' ' : '') + '제' + noStr + '조';
      out += '<button type="button" class="reflink" data-doc="' + esc(target) + '">' + esc(lab) + '</button>';
      last = m.index + m[0].length;
    }
    out += (terms && terms.length ? hl(text.slice(last), terms) : esc(text.slice(last)));
    return out;
  }
  function linesHtml(text, terms, it) {
    var lines = parseLines(text);
    return lines.map(function (l) {
      var m = l.match(/^(제\s?\d+\s?조(?:의\s?\d+)?)\s*(.*)$/);
      if (m) {
        return '<div class="ln lv0 nomk"><span class="tx"><b class="ln-no">' + esc(m[1].replace(/\s+/g, '')) + '</b> ' + txHtml(m[2], terms, it) + '</span></div>';
      }
      return '<div class="ln lv1 nomk"><span class="tx">' + txHtml(l, terms, it) + '</span></div>';
    }).join('');
  }
  function snippetFor(it, terms) {
    var a = it.a;
    if (terms && terms.length) {
      if (allChosungTerms(terms)) {
        var cq0 = terms.join('').replace(/\s+/g, '');
        var bs = choBodySnip(it, cq0);
        if (bs.hit) return bs.raw;
      } else {
        var t = (a.text || '').replace(/\s+/g, ' ');
        var lower = t.toLowerCase();
        for (var i = 0; i < terms.length; i++) {
          var p = lower.indexOf(terms[i]);
          if (p !== -1) return (p > 24 ? '…' : '') + t.slice(Math.max(0, p - 24), p + 80) + '…';
        }
      }
    }
    return clipTx(a.summary || firstSent(a.text), 96);
  }
  function artCard(it, terms, showChapter) {
    var a = it.a;
    var bm = S.bm.indexOf(it.key) !== -1;
    var noTxt = docNoText(it) + (showChapter && a.chapter ? ' · ' + a.chapter : '');
    var badge = it.p === 'ba' ? '<span class="badge b-c">부칙</span>' : '<span class="badge ' + DOCS[it.p].badge + '">' + esc(DOCS[it.p].label) + '</span>';
    return '<button type="button" class="art" data-doc="' + esc(it.key) + '">' +
      '<span class="art-main">' +
        '<span class="art-top">' + badge + '<span class="art-no">' + esc(noTxt) + '</span></span>' +
        '<span class="art-title">' + hl(a.title || '', terms) + '</span>' +
        '<span class="art-snip">' + hl(snippetFor(it, terms), terms) + '</span>' +
      '</span>' + (bm ? '<span class="art-star" aria-label="저장됨">★</span>' : '') + '</button>';
  }
  function tagChips(attr, current) {
    return ['전체'].concat(TOPICS).map(function (t) {
      return '<button type="button" class="chip" ' + attr + '="' + esc(t) + '" aria-pressed="' + (current === t ? 'true' : 'false') + '">' + esc(t) + '</button>';
    }).join('');
  }

  /* ── 홈·검색 ──────────────────────────────────── */
  var HOME_ICONS = {
    b: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.3C10.3 5 8.2 4.4 5.7 4.4c-.8 0-1.5.6-1.5 1.4v10.4c0 .8.7 1.4 1.5 1.4 2.4 0 4.5.6 6.3 1.8"/><path d="M12 6.3c1.7-1.3 3.8-1.9 6.3-1.9.8 0 1.5.6 1.5 1.4v10.4c0 .8-.7 1.4-1.5 1.4-2.4 0-4.5.6-6.3 1.8"/><path d="M12 6.3v13.1"/><path d="M6.7 9.2c1.1 0 2.1.2 3 .7M6.7 12.4c1.1 0 2.1.2 3 .7M17.3 9.2c-1.1 0-2.1.2-3 .7M17.3 12.4c-1.1 0-2.1.2-3 .7"/></svg>',
    l: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.1"/><path d="M12 6.4v13.4"/><path d="M5 7h14"/><path d="M6.2 7L3.5 12.3M6.2 7l2.7 5.3M17.8 7l-2.7 5.3M17.8 7l2.7 5.3"/><path d="M3.5 12.3a2.7 2.7 0 0 0 5.4 0M15.1 12.3a2.7 2.7 0 0 0 5.4 0"/><path d="M8.4 20.2h7.2"/></svg>',
    d: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.3 3.6h6.2l5 5v10.2a1.6 1.6 0 0 1-1.6 1.6H7.3a1.6 1.6 0 0 1-1.6-1.6V5.2a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M13.5 3.6v5h5"/><path d="M8.8 12.6h6.4M8.8 16h4.2"/></svg>',
    j: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4L12 4.4l8 5z"/><path d="M6.4 9.9v7.3M10.1 9.9v7.3M13.9 9.9v7.3M17.6 9.9v7.3"/><path d="M5.8 17.2h12.4"/><path d="M4.3 19.9h15.4"/></svg>',
    g: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.2h11a1.6 1.6 0 0 1 1.6 1.6v12.4a1.6 1.6 0 0 1-1.6 1.6h-11a1.6 1.6 0 0 1-1.6-1.6V5.8a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M8.6 8.4h6.8M8.6 12h6.8M8.6 15.6h4.2"/></svg>'
  };
  function renderHomeBody() {
    var body = D.getElementById('homeBody'); if (!body) return;
    if (!DATA) {
      body.innerHTML = FAILED
        ? '<div class="empty loaderr"><p>법전 자료를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p><button type="button" class="retrybtn" data-retry>다시 불러오기</button></div>'
        : '<div class="skel"><i></i><i></i><i></i><i></i></div>';
      return;
    }
    var q = String(S.q || '').trim();
    if (S.homeSub === 'bm') { body.innerHTML = bookmarksHtml(); return; }
    if (q) { body.innerHTML = searchHtml(q); return; }
    if (S.homeTag) { body.innerHTML = topicHtml(S.homeTag); return; }
    body.innerHTML = homeDefaultHtml();
    if (S.faqOpen) applyFaqFilter();
  }
  function faqItems() { return (DATA && DATA.faq) || []; }
  function faqItemHtml(f) {
    var attr = f.check ? (' data-check="' + esc(f.check) + '"') : (f.doc ? (' data-doc="' + esc(f.doc) + '"') : '');
    return '<button type="button" class="qc-item"' + attr + ' data-faq-cat="' + esc(f.cat || '') + '" data-faq-q="' + esc(String(f.q || '').toLowerCase()) + '">' +
      '<span class="qc-q" aria-hidden="true">Q</span><span class="qc-t">' + esc(f.q) + '</span>' +
      '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 5.8L15.4 12l-6.2 6.2"/></svg></button>';
  }
  function faqCatsList() {
    var faqs = faqItems(), counts = {}, order = [];
    faqs.forEach(function (f) { var c = f.cat || '기타'; if (!counts[c]) { counts[c] = 0; order.push(c); } counts[c]++; });
    order.sort(function (a, b) { var ia = TOPICS.indexOf(a), ib = TOPICS.indexOf(b); return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib); });
    return { order: order, counts: counts };
  }
  function faqPreviewList() {
    var faqs = faqItems(), out = [], used = {};
    FAQ_PREVIEW_CATS.forEach(function (cat) { for (var i = 0; i < faqs.length; i++) if (faqs[i].cat === cat && !used[i]) { out.push(faqs[i]); used[i] = 1; break; } });
    for (var j = 0; j < faqs.length && out.length < 4; j++) if (!used[j]) { out.push(faqs[j]); used[j] = 1; }
    return out.slice(0, 4);
  }
  function faqToolsHtml() {
    var fc = faqCatsList(), allN = faqItems().length;
    return '<div class="faq-tools">' +
      '<div class="chiprow faq-cats" role="group" aria-label="자주 묻는 질문 주제">' +
        '<button type="button" class="chip fcat-chip" data-faq-cat-filter="전체" aria-pressed="' + (S.faqCat === '전체' ? 'true' : 'false') + '">전체 <span class="n" data-fcat-n="전체">' + allN + '</span></button>' +
        fc.order.map(function (c) { return '<button type="button" class="chip fcat-chip" data-faq-cat-filter="' + esc(c) + '" aria-pressed="' + (S.faqCat === c ? 'true' : 'false') + '">' + esc(c) + ' <span class="n" data-fcat-n="' + esc(c) + '">' + fc.counts[c] + '</span></button>'; }).join('') +
      '</div>' +
      '<div class="faq-qbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.9" cy="10.9" r="6.4"/><path d="M15.7 15.7L20.2 20.2"/></svg>' +
        '<input id="faqQ" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" value="' + esc(S.faqQ || '') + '" placeholder="질문 키워드로 찾기 (예: 장기수선충당금)" aria-label="자주 묻는 질문 키워드 검색">' +
        '<button type="button" class="fq-clear" id="faqQClear" data-faqq-clear aria-label="질문 검색어 지우기"' + (S.faqQ ? '' : ' hidden') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 7.2l9.6 9.6M16.8 7.2l-9.6 9.6"/></svg></button>' +
      '</div></div>';
  }
  function applyFaqFilter() {
    var listEl = D.getElementById('faqList'); if (!listEl) return;
    var fq = String(S.faqQ || '').trim().toLowerCase(), fterms = termsOf(fq), cat = S.faqCat || '전체';
    var items = Array.prototype.slice.call(listEl.querySelectorAll('.qc-item[data-faq-cat]')), counts = {}, totalVis = 0;
    items.forEach(function (el) {
      var c = el.getAttribute('data-faq-cat') || '', hay = el.getAttribute('data-faq-q') || '';
      var matchQ = !fterms.length || matchAll(hay, fterms);
      if (matchQ) { counts[c] = (counts[c] || 0) + 1; counts['전체'] = (counts['전체'] || 0) + 1; }
      var show = matchQ && (cat === '전체' || c === cat); el.hidden = !show; if (show) totalVis++;
    });
    Array.prototype.forEach.call(D.querySelectorAll('[data-fcat-n]'), function (n) { n.textContent = String(counts[n.getAttribute('data-fcat-n')] || 0); });
    var emptyEl = D.getElementById('faqEmpty'); if (emptyEl) emptyEl.hidden = totalVis > 0;
    var cnt = D.getElementById('faqCount'); if (cnt) cnt.textContent = (cat === '전체' ? '' : cat + ' · ') + totalVis + '개';
    var fqc = D.getElementById('faqQClear'); if (fqc) fqc.hidden = !fq;
  }
  var FAQ_CHEV_DOWN = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.8 9.2L12 15.4l6.2-6.2"/></svg>';
  function searchHintsHtml() {
    var h = '<div class="search-hints" id="searchHints">';
    if ((S.recentQ || []).length) {
      h += '<div class="hint-head"><span class="hint-k">최근 검색</span><button type="button" class="hint-clear" data-rq-clear-all>전체 삭제</button></div>' +
        '<div class="chiprow rq-row" role="group" aria-label="최근 검색어">' +
        S.recentQ.map(function (w) { return '<span class="rq-item"><button type="button" class="rq-go" data-qchip="' + esc(w) + '">' + esc(w) + '</button><button type="button" class="rq-del" data-qdel="' + esc(w) + '" aria-label="최근 검색어 삭제"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 7.4l9.2 9.2M16.6 7.4l-9.2 9.2"/></svg></button></span>'; }).join('') + '</div>';
    }
    h += '<div class="hint-head"><span class="hint-k">인기 검색어</span></div><div class="chips-wrap hint-chips">' +
      POPULAR_Q.map(function (w) { return '<button type="button" class="chip sm" data-qchip="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '</div></div>';
    return h;
  }
  function recentRowHtml(limit) {
    var rec = (S.recent || []).filter(function (x) { return BY[x.k]; }).slice(0, limit || 6);
    if (!rec.length) return '';
    return '<div class="chiprow recent-chips" role="group" aria-label="최근 본 조문">' + rec.map(function (x) {
      var it = BY[x.k];
      return '<button type="button" class="rchip" data-doc="' + esc(it.key) + '"><span class="badge ' + (it.p === 'ba' ? 'b-c' : DOCS[it.p].badge) + '">' + esc(it.p === 'ba' ? '부칙' : DOCS[it.p].short) + '</span><span class="rno">' + esc(docNoText(it)) + '</span><span class="rt">' + esc(clipTx(it.a.title || '', 22)) + '</span></button>';
    }).join('') + '</div>';
  }
  function homeDefaultHtml() {
    var d = DATA;
    var cards = [
      { k: 'b', count: LISTS.b.length, name: '관리규약', sub: '서면아이파크 2026.5.1. 개정' },
      { k: 'l', count: LISTS.l.length, name: '공동주택관리법', sub: '2026.7.1. 시행' },
      { k: 'd', count: LISTS.d.length, name: '시행령', sub: '대통령령 제36424호' },
      { k: 'j', count: LISTS.j.length, name: '부산시 준칙', sub: '제15차 2025.12.11.' },
      { k: 'g', count: LISTS.g.length, name: '선정지침', sub: '고시 제2024-196호' }
    ];
    var h = '<div class="lawgrid lawgrid-5">' + cards.map(function (c) {
      return '<button type="button" class="lawcard lc-' + (c.k === 'g' ? 'o' : c.k) + '" data-home-law="' + c.k + '">' +
        '<span class="lc-top"><span class="lc-ic">' + HOME_ICONS[c.k] + '</span><svg class="lc-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 5.8L15.4 12l-6.2 6.2"/></svg></span>' +
        '<span class="lc-name">' + esc(c.name) + '</span><span class="lc-sub">' + esc(c.sub) + '</span></button>';
    }).join('') + '</div>';

    h += '<button type="button" class="review-cta" data-goto-review><span class="rcta-ic">' + HOME_ICONS.g + '</span><span class="rcta-tx"><b>회의 검토</b><span>회의자료를 붙여넣으면 위법·쟁점을 1초에 진단</span></span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 5.8L15.4 12l-6.2 6.2"/></svg></button>';

    h += searchHintsHtml();

    h += '<div class="sec-title"><span>자주 찾는 주제</span></div><div class="chips-wrap">' +
      TOPICS.map(function (t) { return '<button type="button" class="chip" data-home-tag="' + esc(t) + '" aria-pressed="' + (S.homeTag === t ? 'true' : 'false') + '">' + esc(t) + '</button>'; }).join('') + '</div>';

    var recentNow = (S.recent || []).filter(function (x) { return BY[x.k]; });
    var bmSub = (S.bm.length ? S.bm.length + '개 저장' : '저장 없음') + (recentNow.length ? ' · 최근 본 조문 ' + recentNow.length + '개' : (S.bm.length ? ' · 눌러서 모아보기' : ' · 조문을 열고 ☆를 누르면 여기에 모여요'));
    h += '<div class="sec-title"><span>내 저장</span></div><button type="button" class="bmcard" data-home-sub="bm"><span class="bm-ic" aria-hidden="true">★</span><span class="bm-tx"><span class="bm-t">저장한 조문</span><span class="bm-s">' + esc(bmSub) + '</span></span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 5.8L15.4 12l-6.2 6.2"/></svg></button>';
    if (recentNow.length) h += '<div class="recent-home"><div class="mini-label">최근 본 조문</div>' + recentRowHtml(6) + '</div>';

    var faqs = faqItems();
    if (faqs.length) {
      var open = !!S.faqOpen;
      h += '<button type="button" class="faq-head" data-faq-toggle aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="faqList"><span>자주 묻는 질문</span><span class="sec-sub"><span id="faqCount">' + faqs.length + '개</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 5.8L15.4 12l-6.2 6.2"/></svg></span></button>';
      if (open) {
        h += faqToolsHtml() + '<div class="qc-list" id="faqList">' + faqs.map(faqItemHtml).join('') + '<div class="faq-empty" id="faqEmpty" hidden>조건에 맞는 질문이 없어요. 다른 키워드나 주제를 골라 보세요.</div><button type="button" class="qc-item qc-more" data-faq-toggle aria-expanded="true"><span class="qc-t">전체 접기</span>' + FAQ_CHEV_DOWN + '</button></div>';
      } else {
        h += '<div class="qc-list" id="faqList">' + faqPreviewList().map(faqItemHtml).join('') + '<button type="button" class="qc-item qc-more" data-faq-toggle aria-expanded="false"><span class="qc-t">전체 ' + faqs.length + '개 펼치기</span>' + FAQ_CHEV_DOWN + '</button></div>';
      }
    }
    h += '<p class="note-line">' + esc(DATA.meta.disclaimer) + '</p>';
    return h;
  }
  function bookmarksHtml() {
    var list = S.bm.filter(function (k) { return BY[k]; });
    var h = '<div class="vhead" style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div><h2>저장한 조문</h2><p>' + list.length + '개 · 이 기기에 저장됨</p></div><button type="button" class="backbtn" data-home-sub="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 5.4L8 12l6.6 6.6"/></svg>홈으로</button></div>';
    var recentNow = (S.recent || []).filter(function (x) { return BY[x.k]; });
    if (recentNow.length) h += '<div class="sec-title" style="margin-top:14px"><span>최근 본 조문</span><span class="sec-sub">' + recentNow.length + '개</span></div>' + recentRowHtml(8);
    h += '<div class="sec-title"><span>저장한 조문</span><span class="sec-sub">' + list.length + '개 · 이 기기에 저장됨</span></div>';
    if (!list.length) return h + '<div class="empty" style="margin-top:4px">아직 저장한 조문이 없어요.<br>조문을 열고 ☆ 북마크를 누르면 여기에 모여요.</div>';
    h += '<div class="list">' + list.map(function (k) {
      var it = BY[k], memo = (S.bmMemo && S.bmMemo[k]) || '';
      return '<div class="bm-item"><div class="bmrow">' + artCard(it, null, true) + '<button type="button" class="bmrm" data-bmc="' + esc(k) + '" aria-label="' + esc(docLabel(it) + ' 저장 해제') + '">★<span>해제</span></button></div>' +
        '<div class="bmemo-wrap"><label class="sr-only" for="bmemo-' + esc(k) + '">메모</label><input class="bmemo-in" id="bmemo-' + esc(k) + '" type="text" maxlength="60" data-bmemo="' + esc(k) + '" value="' + esc(memo) + '" placeholder="한 줄 메모 (예: 단톡방 답변용)" autocomplete="off" spellcheck="false"></div></div>';
    }).join('') + '</div>';
    return h;
  }
  function topicHtml(tag) {
    var items = ALL_LIST.filter(function (it) { return (it.a.tags || []).indexOf(tag) !== -1; });
    var checks = (DATA.checks || []).filter(function (c) { return c.cat === tag; });
    var h = '<div class="vhead" style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div><h2>주제 · ' + esc(tag) + '</h2><p>조문 ' + items.length + '건 · 대조 체크 ' + checks.length + '건</p></div><button type="button" class="backbtn" data-home-tag="' + esc(tag) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 5.4L8 12l6.6 6.6"/></svg>주제 닫기</button></div>';
    h += '<div class="chiprow topic-chips" role="group" aria-label="주제 변경">' + TOPICS.map(function (t) { return '<button type="button" class="chip" data-home-tag="' + esc(t) + '" aria-pressed="' + (t === tag ? 'true' : 'false') + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    h += '<div class="sec-title"><span>조문</span><span class="sec-sub">' + items.length + '건</span></div>';
    h += items.length ? '<div class="list">' + items.map(function (it) { return artCard(it, null, true); }).join('') + '</div>' : '<div class="empty">이 주제에 해당하는 조문이 없어요.</div>';
    if (checks.length) h += '<div class="sec-title"><span>대조 체크</span><span class="sec-sub">' + checks.length + '건</span></div><div class="list">' + checks.map(function (c) { return checkResCard(c, null); }).join('') + '</div>';
    return h;
  }
  function artHay(it) { var a = it.a; return ((a.no || '') + ' ' + (a.label || '') + ' ' + (a.title || '') + ' ' + (a.kw || '') + ' ' + (a.chapter || '') + ' ' + (a.summary || '') + ' ' + (a.text || '')).toLowerCase(); }
  function artScore(it, terms) {
    var a = it.a, title = (a.title || '').toLowerCase(), txt = (a.text || '').toLowerCase(), sc = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (title.indexOf(t) !== -1) sc += 6;
      if (it.p === 'b' && (it.a.label || '').replace(/\s/g, '').indexOf(t) !== -1) sc += 8;
      var c = 0, p = 0; while ((p = txt.indexOf(t, p)) !== -1 && c < 20) { c++; p += t.length; }
      sc += Math.min(c, 6);
    }
    return sc;
  }
  function parseArticleNo(s) {
    var str = String(s || '').replace(/\s+/g, '');
    var m = str.match(/제?(\d+)조?의(\d+)/) || str.match(/^제?(\d+)$/);
    return m ? (m[1] + (m[2] ? '의' + m[2] : '')) : '';
  }
  function parseSearchIntent(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/^(관리규약|규약|공동주택관리법|관리법|법|시행령|준칙|부산시준칙|부산시\s*준칙|선정지침|지침)\s*(?:제)?\s*(\d+)\s*(?:조)?(?:의(\d+))?/);
    if (!m) return null;
    var w = m[1].replace(/\s+/g, ''), p;
    if (w === '관리규약' || w === '규약') p = 'b';
    else if (w === '시행령') p = 'd';
    else if (w.indexOf('준칙') !== -1) p = 'j';
    else if (w.indexOf('지침') !== -1) p = 'g';
    else p = 'l';
    var t = m[2] + (m[3] ? '의' + m[3] : '');
    return BY[p + t] ? BY[p + t] : null;
  }
  function jumpCardHtml(it) {
    return '<button type="button" class="jumpcard" data-doc="' + esc(it.key) + '">' +
      '<span class="jc-top"><span class="badge ' + DOCS[it.p].badge + '">바로 이동</span><span class="jc-no">' + esc(DOCS[it.p].short + ' ' + docNoText(it)) + '</span></span>' +
      '<span class="jc-title">' + esc(it.a.title || '') + '</span><span class="jc-snip">' + esc(clipTx(it.a.summary || firstSent(it.a.text), 90)) + '</span>' +
      '<span class="jc-go">조문 열기 ›</span></button>';
  }
  function searchHtml(q) {
    var terms = termsOf(q), ql = q.toLowerCase();
    var isCho = allChosungTerms(terms), cq = isCho ? terms.join('').replace(/\s+/g, '') : '';
    var h = '<div class="search-filterbar" id="searchFilterbar"><div class="chiprow" role="group" aria-label="검색 유형">';
    var types = [['all', '전체'], ['b', '관리규약'], ['law', '법령'], ['chk', '대조 체크'], ['case', '판례'], ['faq', 'FAQ']];
    var counts = { all: 0, b: 0, law: 0, chk: 0, case: 0, faq: 0 };
    var arts = [];
    if (isCho) {
      var scored = [];
      ALL_LIST.forEach(function (it) { var sc = choScore(it, cq); if (sc >= 0) scored.push({ it: it, sc: sc }); });
      scored.sort(function (a, b) { return (b.sc - a.sc) || (numVal(a.it) - numVal(b.it)); });
      arts = scored.map(function (x) { return x.it; });
    } else {
      arts = ALL_LIST.filter(function (it) { return matchAll(artHay(it), terms); });
    }
    counts.all = arts.length; arts.forEach(function (it) { if (it.p === 'b') counts.b++; else counts.law++; });
    var chks = (DATA.checks || []).filter(function (c) { return matchAll(((c.title || '') + ' ' + (c.q || '') + ' ' + (c.summary || '') + ' ' + (c.cat || '')).toLowerCase(), terms); });
    var cases = (DATA.precedents || []).filter(function (p) { return matchAll(((p.caseNo || '') + ' ' + (p.title || '') + ' ' + (p.holding || '') + ' ' + (p.point || '') + ' ' + (p.tags || []).join(' ')).toLowerCase(), terms); });
    var faqs = faqItems().filter(function (f) { return matchAll(((f.q || '') + ' ' + (f.cat || '')).toLowerCase(), terms); });
    counts.chk = chks.length; counts.case = cases.length; counts.faq = faqs.length;
    h += types.map(function (t) {
      var on = S.searchType === t[0];
      return '<button type="button" class="chip" data-stype="' + t[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + t[1] + ' <span class="n">' + (t[0] === 'all' ? (arts.length + chks.length + cases.length + faqs.length) : counts[t[0]]) + '</span></button>';
    }).join('') + '</div></div>';

    var intent = parseSearchIntent(q);
    if (intent) h += '<div class="jumpcards">' + jumpCardHtml(intent) + '</div>';

    function show(t) { return S.searchType === 'all' || S.searchType === t; }
    if (show('b') || show('law')) {
      var artShow = arts.filter(function (it) { return show('b') ? (it.p === 'b' || S.searchType === 'b') : true; });
      if (S.searchType === 'law') artShow = arts.filter(function (it) { return it.p !== 'b'; });
      if (artShow.length) {
        h += '<div class="sec-title"><span>조문</span><span class="sec-sub">' + artShow.length + '건</span></div><div class="list">' + artShow.slice(0, 60).map(function (it) { return artCard(it, terms, true); }).join('') + '</div>';
        if (artShow.length > 60) h += '<p class="note-line">상위 60건만 보여요. 검색어를 더 구체적으로 입력해 보세요.</p>';
      }
    }
    if (show('chk') && chks.length) {
      h += '<div class="sec-title"><span>대조 체크</span><span class="sec-sub">' + chks.length + '건</span></div><div class="list">' + chks.slice(0, 20).map(function (c) { return checkResCard(c, terms); }).join('') + '</div>';
    }
    if (show('case') && cases.length) {
      h += '<div class="sec-title"><span>판례</span><span class="sec-sub">' + cases.length + '건</span></div><div class="list">' + cases.slice(0, 15).map(function (p) { return caseResCard(p, terms); }).join('') + '</div>';
    }
    if (show('faq') && faqs.length) {
      h += '<div class="sec-title"><span>자주 묻는 질문</span><span class="sec-sub">' + faqs.length + '건</span></div><div class="qc-list">' + faqs.slice(0, 20).map(faqItemHtml).join('') + '</div>';
    }
    if (!arts.length && !chks.length && !cases.length && !faqs.length) {
      h += '<div class="empty">‘' + esc(q) + '’에 해당하는 조문·체크·판례·FAQ가 없어요.<br>예: 장기수선충당금, ㅈㄱㅅㅅ, 해임, 회의록, 공동주택관리법 29조</div>';
    }
    return h;
  }
  function searchSuggestHtml(q) {
    if (!q) return searchHintsHtml();
    return '';
  }

  /* ── 관리규약 탭 ──────────────────────────────── */
  function renderBylaw() {
    var body = D.getElementById('bylawBody'); if (!body || !DATA) return;
    var st = S.bylaw, m = DATA.meta;
    var h = '<div class="vhead"><h2>서면아이파크 관리규약</h2><p>' + esc(m.bylawSource) + '</p><div class="vmeta">' + esc(m.bylawRevision) + ' · 전 ' + LISTS.b.length + '조 수록</div></div>';
    h += '<div class="chiprow" style="margin-top:8px" role="group" aria-label="장별 보기">' + ['전체'].concat(CHAPTERS).map(function (c) {
      return '<button type="button" class="chip" data-bchap="' + esc(c) + '" aria-pressed="' + (st.chapter === c ? 'true' : 'false') + '">' + esc(c.replace(/^제(\d+)장\s*/, '$1장 ')) + '</button>';
    }).join('') + '</div>';
    h += '<div class="chiprow" role="group" aria-label="주제별 보기">' + tagChips('data-btag', st.tag) + '</div>';

    var list = LISTS.b.filter(function (it) {
      if (st.chapter !== '전체' && it.a.chapter !== st.chapter) return false;
      if (st.tag !== '전체' && (it.a.tags || []).indexOf(st.tag) === -1) return false;
      return true;
    });
    h += '<div class="listbar"><div class="count-line">' + (st.chapter === '전체' ? '관리규약 <b>' + list.length + '</b>조 / 전체 ' + LISTS.b.length + '조' : '<b>' + esc(st.chapter) + '</b> · ' + list.length + '조') + (st.tag !== '전체' ? ' · 주제 <b>' + esc(st.tag) + '</b>' : '') + '</div>' +
      '<button type="button" class="jumpbtn" data-jump-open="b" aria-haspopup="dialog">조문 바로가기' + JUMP_CHEV + '</button></div>';

    if (!list.length) h += '<div class="empty">조건에 맞는 관리규약 조문이 없어요.</div>';
    else if (st.chapter === '전체') {
      var byCh = {}, order = [];
      list.forEach(function (it) { var c = it.a.chapter || ''; if (!byCh[c]) { byCh[c] = []; order.push(c); } byCh[c].push(it); });
      order.sort(function (a, b) { return chapNum(a) - chapNum(b); });
      order.forEach(function (c) {
        var open = !st.closedCh[c];
        h += '<button type="button" class="chhead" data-fold-ch="' + esc(c) + '" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="chh-t">' + esc(c) + ' <span class="ch-n">' + byCh[c].length + '조</span></span>' + FOLD_CHEV + '</button>';
        if (open) h += '<div class="list">' + byCh[c].map(function (it) { return artCard(it, null, false); }).join('') + '</div>';
      });
    } else {
      h += '<div class="list">' + list.map(function (it) { return artCard(it, null, false); }).join('') + '</div>';
    }

    if (st.chapter === '전체' && st.tag === '전체') {
      h += '<details class="addenda"' + (st.showAdd ? ' open' : '') + ' data-fold-add><summary>부칙 ' + (DATA.bylawAddenda || []).length + '개 · 별표·별지·별첨 ' + (DATA.appendix || []).length + '건 보기</summary><div class="add-body">' +
        '<div class="forms-h">부칙</div>' + (DATA.bylawAddenda || []).map(function (a, i) {
          var it = BY['ba' + (i + 1)];
          return '<button type="button" class="relchip" data-doc="ba' + (i + 1) + '"><span class="rc-tag">부칙</span><span>' + esc(prettyNo(String(i + 1)) + ' ' + (a.title || '')) + '</span></button>';
        }).join('') +
        '<div class="forms-h">별표 · 별지 서식 · 별첨</div><div class="appx-list">' + (DATA.appendix || []).map(function (x) {
          return '<div class="appx"><span class="appx-k">' + esc(x.kind) + '</span><span class="appx-t"><b>' + esc(x.label) + '</b> ' + esc(x.title) + '</span><span class="appx-r">' + esc(x.ref) + '</span></div>';
        }).join('') + '</div></div></details>';
    }
    body.innerHTML = h;
  }

  /* ── 법령·준칙 탭 ─────────────────────────────── */
  function docMetaLine(cat) {
    var m = DATA.meta;
    if (cat === 'l') return m.lawEnforced;
    if (cat === 'd') return m.decreeEnforced;
    if (cat === 'j') return m.junchikEnforced;
    if (cat === 'g') return m.guideEnforced;
    return '공동주택관리법 · 시행령 · 부산시 준칙 · 선정지침';
  }
  function renderLaws() {
    var body = D.getElementById('lawsBody'); if (!body || !DATA) return;
    var st = S.laws, m = DATA.meta;
    var heads = {
      all: { t: '법령·준칙', s: '공동주택관리법 · 시행령 · 부산시 관리규약 준칙 · 선정지침' },
      l: { t: '공동주택관리법', s: m.lawTitle + ' (법률)' },
      d: { t: '공동주택관리법 시행령', s: m.decreeTitle },
      j: { t: '부산시 관리규약 준칙', s: m.junchikTitle },
      g: { t: '사업자 선정지침', s: m.guideTitle }
    };
    var head = heads[st.cat] || heads.all;
    var h = '<div class="vhead"><h2>' + esc(head.t) + '</h2><p>' + esc(head.s) + '</p><div class="vmeta">' + esc(docMetaLine(st.cat)) + '</div></div>';

    h += '<div class="seg2 seg4" role="tablist" aria-label="법령 구분" style="margin-top:8px">' +
      [['l', '법률'], ['d', '시행령'], ['j', '부산 준칙'], ['g', '선정지침']].map(function (x) {
        return '<button type="button" role="tab" data-law-cat="' + x[0] + '" aria-selected="' + (st.cat === x[0] ? 'true' : 'false') + '">' + x[1] + '</button>';
      }).join('') + '</div>';

    if (st.cat === 'j') {
      h += '<div class="chiprow" role="group" aria-label="준칙 장별 보기">' + ['전체'].concat(J_CHAPTERS).map(function (c) {
        return '<button type="button" class="chip" data-jchap="' + esc(c) + '" aria-pressed="' + (st.chapter === c ? 'true' : 'false') + '">' + esc(c.replace(/^제(\d+)장\s*/, '$1장 ')) + '</button>';
      }).join('') + '</div>';
    }
    h += '<div class="chiprow" role="group" aria-label="주제별 보기">' + tagChips('data-law-tag', st.tag) + '</div>';

    var pool = st.cat === 'all' ? LISTS.l.concat(LISTS.d, LISTS.j, LISTS.g) : LISTS[st.cat] || [];
    var list = pool.filter(function (it) {
      if (st.tag !== '전체' && (it.a.tags || []).indexOf(st.tag) === -1) return false;
      if (st.cat === 'j' && st.chapter && st.chapter !== '전체' && it.a.chapter !== st.chapter) return false;
      return true;
    });
    var label = { all: '전체', l: '법률', d: '시행령', j: '부산 준칙', g: '선정지침' }[st.cat] || '전체';
    var countTxt = st.cat === 'all'
      ? '법률 <b>' + LISTS.l.length + '</b>조 · 시행령 <b>' + LISTS.d.length + '</b>조 · 준칙 <b>' + LISTS.j.length + '</b>조 · 지침 <b>' + LISTS.g.length + '</b>조'
      : label + ' <b>' + list.length + '</b>조 / 전체 ' + pool.length + '조';
    h += '<div class="listbar"><div class="count-line">' + countTxt + (st.tag !== '전체' ? ' · 주제 <b>' + esc(st.tag) + '</b>' : '') + '</div>' +
      (st.cat === 'all'
        ? '<div class="chiprow jump-trio" role="group" aria-label="조문 바로가기"><button type="button" class="jumpbtn sm" data-jump-open="l">법률</button><button type="button" class="jumpbtn sm" data-jump-open="d">시행령</button><button type="button" class="jumpbtn sm" data-jump-open="j">준칙</button><button type="button" class="jumpbtn sm" data-jump-open="g">지침</button></div>'
        : '<button type="button" class="jumpbtn" data-jump-open="' + st.cat + '" aria-haspopup="dialog">조문 바로가기' + JUMP_CHEV + '</button>') + '</div>';

    if (!list.length) h += '<div class="empty">조건에 맞는 조문이 없어요.</div>';
    else if (st.cat === 'all') {
      [['l', '공동주택관리법', 'l'], ['d', '공동주택관리법 시행령', 'd'], ['j', '부산광역시 공동주택 관리규약 준칙', 'j'], ['g', '주택관리업자 및 사업자 선정지침', 'g']].forEach(function (g) {
        var sub = list.filter(function (it) { return it.p === g[0]; });
        if (!sub.length) return;
        h += '<h3 class="chhead plain">' + esc(g[1]) + ' <span class="ch-n">' + sub.length + '조</span></h3><div class="list">' + sub.map(function (it) { return artCard(it, null, false); }).join('') + '</div>';
      });
    } else if (st.cat === 'j' && (!st.chapter || st.chapter === '전체')) {
      J_CHAPTERS.forEach(function (c) {
        var sub = list.filter(function (it) { return it.a.chapter === c; });
        if (!sub.length) return;
        var open = !st.closedCh[c];
        h += '<button type="button" class="chhead" data-fold-jch="' + esc(c) + '" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="chh-t">' + esc(c) + ' <span class="ch-n">' + sub.length + '조</span></span>' + FOLD_CHEV + '</button>';
        if (open) h += '<div class="list">' + sub.map(function (it) { return artCard(it, null, false); }).join('') + '</div>';
      });
    } else {
      h += '<div class="list">' + list.map(function (it) { return artCard(it, null, false); }).join('') + '</div>';
    }
    if (st.cat === 'l') h += '<p class="note-line">※ 공동주택관리법 제54조~제62조는 삭제된 조문이라 목록에서 빠져 있습니다. 현행 104개 조문 수록.</p>';
    body.innerHTML = h;
  }

  /* ── 대조·판례 탭 ─────────────────────────────── */
  function verdictShort(v) { return v === '절차 보완' ? '절차 보완' : v === '법 우선' ? '법 우선' : v === '조건부' ? '조건부' : v === '적합 주의' ? '적합 주의' : v; }
  function refChipsHtml(c) {
    var h = '';
    arr(c.bylaw).forEach(function (b) { var it = BY['b' + b]; if (it) h += '<button type="button" class="refchip" data-doc="' + esc(it.key) + '">관리규약 ' + esc(prettyNo(b)) + '</button>'; });
    arr(c.law).forEach(function (k) { var it = BY[k]; if (it) h += '<button type="button" class="refchip" data-doc="' + esc(it.key) + '">' + esc((it.p === 'ba' ? '' : DOCS[it.p].short) + ' ' + docNoText(it)) + '</button>'; });
    return h;
  }
  function precChipsHtml(list) {
    if (!list || !list.length) return '';
    return '<div class="blk refs precs"><h4>관련 판례</h4><div class="refchips">' + list.map(function (pid) {
      var p = PREC_BY_ID[pid]; if (!p) return '';
      return '<button type="button" class="refchip prec-chip" data-case="' + esc(p.id) + '">⚖ ' + esc(p.caseNo) + ' ' + esc((p.court || '').replace(/(지방법원|고등법원)/, '').slice(0, 6)) + '</button>';
    }).join('') + '</div></div>';
  }
  function checkRefCount(c) { return arr(c.bylaw).length + arr(c.law).length + arr(c.precedents).length; }
  function checkCard(c, terms, expanded) {
    var v = VCLS[c.verdict] || c.state || 'warn', open = !!expanded;
    var nRef = checkRefCount(c);
    var an = c.analysis || {};
    function blk(cls, label, items) {
      if (!arr(items).length) return '';
      return '<div class="blk ' + cls + '"><h4>' + label + '</h4><ul>' + arr(items).map(function (x) { return '<li>' + hl(x, terms) + '</li>'; }).join('') + '</ul></div>';
    }
    var precs = arr(c.precedents).map(function (pid) { return PREC_BY_ID[pid]; }).filter(Boolean);
    return '<article class="card chk' + (open ? ' open' : '') + '" id="chk-' + esc(c.id) + '" data-chk="' + esc(c.id) + '">' +
      '<button type="button" class="chk-head" data-chk-toggle="' + esc(c.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="chkb-' + esc(c.id) + '">' +
        '<span class="chk-main"><span class="chk-top"><span class="vbadge v-' + v + '">' + esc(c.verdict) + '</span>' + (nRef ? '<span class="chk-refn">근거 ' + nRef + '</span>' : '') + '<span class="chk-cat">' + esc(c.cat) + '</span></span>' +
        '<span class="chk-h3">' + hl(c.title, terms) + '</span><span class="chk-one">' + hl(c.q, terms) + '</span></span>' + FOLD_CHEV + '</button>' +
      '<div class="chk-fold" id="chkb-' + esc(c.id) + '"><div class="chk-fold-in"><div class="chk-body">' +
        '<div class="chk-acts"><button type="button" class="chk-act" data-copy-chk="' + esc(c.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.8" y="8.8" width="10.6" height="10.6" rx="2.3"/><path d="M15.4 5.2H6.6A1.6 1.6 0 0 0 5 6.8v8.8"/></svg>요약 복사</button>' +
        '<button type="button" class="chk-act" data-copy-chk-link="' + esc(c.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 13.8a4.1 4.1 0 0 0 5.8 0l2.8-2.8a4.1 4.1 0 0 0-5.8-5.8l-1.1 1.1"/><path d="M13.8 10.2a4.1 4.1 0 0 0-5.8 0l-2.8 2.8a4.1 4.1 0 0 0 5.8 5.8l1.1-1.1"/></svg>링크 복사</button></div>' +
        '<p class="chk-sum">' + hl(c.summary, terms) + '</p>' +
        (arr(c.points).length ? '<div class="blk points"><h4>대조 핵심</h4><ul>' + c.points.map(function (x) { return '<li>' + hl(x, terms) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<div class="law4"><div class="law4-h">4단 법리 안내</div>' +
          '<div class="l4"><span class="l4-n">1</span><div><b>상위법과 관리규약의 구속력</b>' + arr(an.binding).map(function (x) { return '<p>' + hl(x, terms) + '</p>'; }).join('') + '</div></div>' +
          '<div class="l4"><span class="l4-n">2</span><div><b>형사처벌·행정제재 가능성</b>' + arr(an.penalty).map(function (x) { return '<p>' + hl(x, terms) + '</p>'; }).join('') + '</div></div>' +
          '<div class="l4"><span class="l4-n">3</span><div><b>민사·행정상 결의 효력</b>' + arr(an.effect).map(function (x) { return '<p>' + hl(x, terms) + '</p>'; }).join('') + '</div></div>' +
          '<div class="l4"><span class="l4-n">4</span><div><b>실무 확인 포인트</b>' + arr(an.action).map(function (x) { return '<p>' + hl(x, terms) + '</p>'; }).join('') + '</div></div>' +
        '</div>' +
        '<div class="blk refs"><h4>근거 조문</h4><div class="refchips">' + refChipsHtml(c) + '</div></div>' +
        (precs.length ? '<div class="blk refs precs"><h4>관련 판례</h4>' + precs.map(function (p) {
          return '<button type="button" class="prow" data-case="' + esc(p.id) + '"><span class="prow-top"><b>' + esc(p.caseNo) + '</b><span>' + esc(p.court + (p.date ? ' · ' + p.date : '')) + '</span></span><span class="prow-t">' + esc(p.title) + '</span><span class="prow-h">' + esc(p.point || p.holding || '') + '</span></button>';
        }).join('') + '</div>' : '') +
      '</div></div></div></article>';
  }
  function checkResCard(c, terms) {
    var v = VCLS[c.verdict] || c.state || 'warn';
    return '<button type="button" class="res-chk" data-check="' + esc(c.id) + '"><span class="rc-top"><span class="badge b-chk">대조 체크</span><span class="vbadge v-' + v + '">' + esc(c.verdict) + '</span><span class="art-no">' + esc(c.cat || '') + '</span></span><span class="rc-title">' + hl(c.title, terms) + '</span><span class="rc-text">' + hl(c.q, terms) + '</span></button>';
  }
  function caseResCard(p, terms) {
    return '<button type="button" class="res-chk" data-case="' + esc(p.id) + '"><span class="rc-top"><span class="badge b-l">판례</span><span class="art-no">' + esc(p.caseNo) + '</span></span><span class="rc-title">' + hl(p.title, terms) + '</span><span class="rc-text">' + hl(clipTx(p.point || p.holding, 120), terms) + '</span></button>';
  }
  function precCard(p, terms, open) {
    var linked = PREC_BY_CHECK[p.id] || [];
    var refs = arr(p.refs).map(function (k) { var it = BY[k]; return it ? '<button type="button" class="refchip" data-doc="' + esc(it.key) + '">' + esc(DOCS[it.p].short + ' ' + docNoText(it)) + '</button>' : ''; }).join('');
    return '<article class="card case' + (open ? ' open' : '') + '" id="case-' + esc(p.id) + '" data-casecard="' + esc(p.id) + '">' +
      '<button type="button" class="case-head" data-case-toggle="' + esc(p.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="case-main"><span class="case-no">⚖ ' + esc(p.caseNo) + '</span><span class="case-t">' + hl(p.title, terms) + '</span><span class="case-meta">' + esc(p.court + (p.date ? ' · ' + p.date + ' 선고' : '')) + '</span></span>' + FOLD_CHEV + '</button>' +
      '<div class="chk-fold"><div class="chk-fold-in"><div class="chk-body">' +
        '<p class="chk-sum"><b>요지</b> ' + hl(p.holding, terms) + '</p>' +
        '<div class="blk points"><h4>실무 포인트</h4><p class="point-p">' + hl(p.point || '', terms) + '</p></div>' +
        '<div class="blk refs"><h4>관련 조문</h4><div class="refchips">' + refs + '</div></div>' +
        (linked.length ? '<div class="blk refs"><h4>이 판례가 연결된 대조 체크</h4><div class="refchips">' + linked.map(function (c) { return '<button type="button" class="refchip" data-check="' + esc(c.id) + '">' + esc(c.title) + '</button>'; }).join('') + '</div></div>' : '') +
        (p.link ? '<p class="case-src"><a href="' + esc(p.link) + '" target="_blank" rel="noopener">원문·출처 보기 ↗</a></p>' : '') +
      '</div></div></div></article>';
  }
  function renderChecks() {
    var body = D.getElementById('checksBody'); if (!body || !DATA) return;
    var st = S.checks, checks = DATA.checks || [], precs = DATA.precedents || [];
    var h = '<div class="vhead"><h2>대조·판례</h2><p>관리규약과 공동주택관리법·시행령·부산시 준칙·선정지침을 대조한 체크 ' + checks.length + '항목과 검증 판례 ' + precs.length + '건.</p></div>';
    h += '<div class="seg2" role="tablist" aria-label="대조와 판례" style="margin-top:8px">' +
      '<button type="button" role="tab" data-seg="check" aria-selected="' + (st.seg === 'check' ? 'true' : 'false') + '">대조 체크 <span class="n">' + checks.length + '</span></button>' +
      '<button type="button" role="tab" data-seg="prec" aria-selected="' + (st.seg === 'prec' ? 'true' : 'false') + '">핵심 판례 <span class="n">' + precs.length + '</span></button></div>';

    if (st.seg === 'check') {
      h += '<div class="chiprow" role="group" aria-label="체크 주제">' + ['전체'].concat(CHECK_CATS).map(function (c) {
        return '<button type="button" class="chip" data-chk-cat="' + esc(c) + '" aria-pressed="' + (st.cat === c ? 'true' : 'false') + '">' + esc(c) + '</button>';
      }).join('') + '</div>';
      var vcounts = {}; checks.forEach(function (c) { vcounts[c.verdict] = (vcounts[c.verdict] || 0) + 1; });
      var vlist = ['전체'].concat(VERDICTS.filter(function (v) { return vcounts[v]; }));
      h += '<div class="chiprow verdictrow" role="group" aria-label="판정별 보기">' + vlist.map(function (v) {
        var lab = v === '전체' ? '전체' : verdictShort(v), cnt = v === '전체' ? checks.length : (vcounts[v] || 0), dot = v === '전체' ? 'all' : (VCLS[v] || 'warn');
        return '<button type="button" class="chip" data-chk-verdict="' + esc(v) + '" aria-pressed="' + (st.verdict === v ? 'true' : 'false') + '"><span class="vdot d-' + dot + '" aria-hidden="true"></span>' + esc(lab) + ' <span class="n">' + cnt + '</span></button>';
      }).join('') + '</div>';
      var list = checks.filter(function (c) {
        if (st.cat !== '전체' && c.cat !== st.cat) return false;
        if (st.verdict !== '전체' && c.verdict !== st.verdict) return false;
        return true;
      });
      var allOpen = list.length && list.every(function (c) { return !!st.open[c.id]; });
      h += '<div class="foldbar"><div class="count-line">대조 체크 <b>' + list.length + '</b>항목' + (st.cat !== '전체' ? ' · 주제 <b>' + esc(st.cat) + '</b>' : '') + (st.verdict !== '전체' ? ' · 판정 <b>' + esc(st.verdict) + '</b>' : '') + '</div>' +
        '<button type="button" class="foldall" data-chk-all aria-pressed="' + (allOpen ? 'true' : 'false') + '">' + (allOpen ? '전체 접기' : '전체 펼치기') + '</button></div>';
      h += list.length ? '<div class="list">' + list.map(function (c) { return checkCard(c, null, !!st.open[c.id]); }).join('') + '</div>' : '<div class="empty">해당 조건의 체크 항목이 없어요.</div>';
    } else {
      var tagsP = []; precs.forEach(function (p) { arr(p.tags).forEach(function (t) { if (tagsP.indexOf(t) === -1) tagsP.push(t); }); });
      h += '<div class="foldbar"><div class="count-line">검증 판례 <b>' + precs.length + '</b>건 · 대법원·하급심</div><button type="button" class="foldall" data-prec-all aria-pressed="false">전체 펼치기</button></div>';
      h += '<div class="list">' + precs.map(function (p) { return precCard(p, null, !!st.openPrec[p.id]); }).join('') + '</div>';
    }
    body.innerHTML = h;
  }

  /* ── 조문 상세 ────────────────────────────────── */
  function renderDetail(key) {
    var it = BY[key]; if (!it) return;
    var a = it.a, p = it.p;
    if (it.p !== 'ba') markRecent(key);
    var terms = S.detailQuery ? termsOf(S.detailQuery) : null;
    var kicker;
    if (p === 'b') kicker = (a.chapter || '') + ' · ' + docNoText(it);
    else if (p === 'ba') kicker = '서면아이파크 관리규약 부칙 · ' + docNoText(it);
    else kicker = DOCS[p].full + ' · ' + docNoText(it);
    var relDocs = [], cks = [];
    if (p === 'b' || p === 'ba') {
      cks = (CHECK_BY_DOC[key] || []).slice();
      (it.precedents || []).forEach(function (pr) { if (pr.refs) pr.refs.forEach(function (r) { if (BY[r] && relDocs.indexOf(BY[r]) === -1 && r.charAt(0) !== 'b') relDocs.push(BY[r]); }); });
    } else {
      cks = (CHECK_BY_DOC[key] || []).slice();
    }
    // 중복 체크 정리
    var seen = {}; cks = cks.filter(function (c) { if (seen[c.id]) return false; seen[c.id] = 1; return true; });
    if (p === 'j') { // 준칙 ↔ 관리규약 같은 번호
      var bib = BY['b' + it.t]; if (bib) relDocs.unshift(bib);
    }
    if (p === 'b' && BY['j' + it.t]) relDocs.push(BY['j' + it.t]);

    var pool = p === 'ba' ? [BY.ba1, BY.ba2, BY.ba3, BY.ba4].filter(Boolean) : (LISTS[p] || []);
    var idx = -1; for (var i = 0; i < pool.length; i++) if (pool[i].key === key) { idx = i; break; }
    var prev = idx > 0 ? pool[idx - 1] : null, next = idx >= 0 && idx + 1 < pool.length ? pool[idx + 1] : null;
    var bm = S.bm.indexOf(key) !== -1;
    var quick = '';
    if (relDocs.length) quick += '<button type="button" class="qchip" data-scroll-to="rel-docs"><span>관련 조문</span><span class="n">' + relDocs.length + '</span><span class="arr" aria-hidden="true">↓</span></button>';
    if (cks.length) quick += '<button type="button" class="qchip" data-scroll-to="rel-checks"><span>관련 대조 체크</span><span class="n">' + cks.length + '</span><span class="arr" aria-hidden="true">↓</span></button>';
    if ((it.precedents || []).length) quick += '<button type="button" class="qchip" data-scroll-to="rel-cases"><span>관련 판례</span><span class="n">' + it.precedents.length + '</span><span class="arr" aria-hidden="true">↓</span></button>';
    var qbar = S.detailQuery ? '<div class="dt-qbar" id="dtQbar" hidden><span class="qbar-t">검색어 ‘<b>' + esc(S.detailQuery) + '</b>’ <b id="dtQCount">0</b>곳</span></div>' : '';
    var h = '<div class="dt-topbar"><button type="button" class="backbtn" data-dt-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 5.4L8 12l6.6 6.6"/></svg>목록으로</button></div>' + qbar +
      '<div class="dt-actions">' +
        '<button type="button" class="actbtn" id="dtBmBtn" data-bm-toggle="' + esc(key) + '" aria-pressed="' + (bm ? 'true' : 'false') + '"><span class="st" aria-hidden="true">' + (bm ? '★' : '☆') + '</span><span class="lb">' + (bm ? '저장됨' : '북마크') + '</span></button>' +
        '<button type="button" class="actbtn" data-copy-text="' + esc(key) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.8" y="8.8" width="10.6" height="10.6" rx="2.3"/><path d="M15.4 5.2H6.6A1.6 1.6 0 0 0 5 6.8v8.8"/></svg>원문 복사</button>' +
        '<button type="button" class="actbtn" data-copy-link="' + esc(key) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 13.8a4.1 4.1 0 0 0 5.8 0l2.8-2.8a4.1 4.1 0 0 0-5.8-5.8l-1.1 1.1"/><path d="M13.8 10.2a4.1 4.1 0 0 0-5.8 0l-2.8 2.8a4.1 4.1 0 0 0 5.8 5.8l1.1-1.1"/></svg>조문 링크 복사</button>' +
      '</div>' + (quick ? '<div class="dt-quicknav" role="group" aria-label="관련 바로가기">' + quick + '</div>' : '') +
      '<article class="card dt"><div class="dt-kicker">' + esc(kicker) + '</div><h1 class="dt-title">' + hl(a.title || '', terms) + '</h1>' +
      '<div class="dt-body"><div class="al">' + linesHtml(a.text || '', terms, it) + '</div></div></article>';
    if (relDocs.length) h += '<div class="relsec" id="rel-docs"><h3>관련 조문</h3><div class="relchips">' + relDocs.map(function (r) {
      return '<button type="button" class="relchip" data-doc="' + esc(r.key) + '"><span class="rc-tag">' + esc(r.p === 'ba' ? '부칙' : DOCS[r.p].short) + '</span><span>' + esc(docNoText(r) + ' ' + (r.a.title || '')) + '</span></button>';
    }).join('') + '</div></div>';
    if (cks.length) h += '<div class="relsec" id="rel-checks"><h3>관련 대조 체크</h3><div class="relchips">' + cks.map(function (c) {
      var v = VCLS[c.verdict] || 'warn';
      return '<button type="button" class="relchip chkchip" data-check="' + esc(c.id) + '"><span class="rc-tag">' + esc(verdictShort(c.verdict)) + '</span><span>' + esc(c.title) + '</span></button>';
    }).join('') + '</div></div>';
    if ((it.precedents || []).length) h += '<div class="relsec" id="rel-cases"><h3>관련 판례</h3><div class="relchips">' + it.precedents.map(function (pr) {
      return '<button type="button" class="relchip" data-case="' + esc(pr.id) + '"><span class="rc-tag">⚖ ' + esc(pr.caseNo) + '</span><span>' + esc(pr.title) + '</span></button>';
    }).join('') + '</div></div>';
    if (p === 'l' || p === 'd' || p === 'j' || p === 'g') h += '<p class="dt-note">출처: ' + esc(DOCS[p].full) + ' · ' + esc(docMetaLine(p)) + '</p>';
    h += '<div class="dt-nav" role="navigation" aria-label="이전·다음 조문"><div class="dt-nav-in">' +
      (prev ? '<button type="button" class="dtnav-btn prev" data-doc="' + esc(prev.key) + '"><span class="dn-dir">‹ 이전</span><span class="dn-no">' + esc(docNoText(prev)) + '</span><span class="dn-t">' + esc(prev.a.title || '') + '</span></button>' : '<button type="button" class="dtnav-btn prev" disabled><span class="dn-dir">‹ 이전</span><span class="dn-t">첫 조문</span></button>') +
      (next ? '<button type="button" class="dtnav-btn next" data-doc="' + esc(next.key) + '"><span class="dn-dir">다음 ›</span><span class="dn-no">' + esc(docNoText(next)) + '</span><span class="dn-t">' + esc(next.a.title || '') + '</span></button>' : '<button type="button" class="dtnav-btn next" disabled><span class="dn-dir">다음 ›</span><span class="dn-t">마지막 조문</span></button>') +
      '</div></div><div class="dt-endspace" aria-hidden="true"></div>';
    D.getElementById('detailBody').innerHTML = h;
    var bar = D.getElementById('dtQbar');
    if (bar) { var mk = D.querySelectorAll('#detailBody .dt mark'); if (mk.length) { bar.hidden = false; var qc = D.getElementById('dtQCount'); if (qc) qc.textContent = String(mk.length); } }
    D.title = docNoText(it) + ' ' + (a.title || '') + ' · ' + APP_TITLE;
    S.detailLabel = docLabel(it) + (a.title ? ' · ' + a.title : '');
    syncTopDoc();
  }
  function syncTopDoc() {
    var bd = D.getElementById('brandDoc'), bt = D.querySelector('.brand-tx'), bb = D.querySelector('.brand'), tb = D.getElementById('topbar');
    if (!bd || !bt) return;
    var on = !!(S.detail && BY[S.detail] && (W.scrollY || 0) > 120);
    if (on) { if (bd.textContent !== S.detailLabel) bd.textContent = S.detailLabel; bd.hidden = false; bt.hidden = true; if (tb) tb.classList.add('doc-mode'); }
    else { bd.hidden = true; bt.hidden = false; if (tb) tb.classList.remove('doc-mode'); }
  }
  function updateDetailBmBtn() {
    var b = D.getElementById('dtBmBtn'); if (!b) return;
    var on = S.bm.indexOf(b.getAttribute('data-bm-toggle')) !== -1;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var st = b.querySelector('.st'), lb = b.querySelector('.lb');
    if (st) st.textContent = on ? '★' : '☆'; if (lb) lb.textContent = on ? '저장됨' : '북마크';
  }
  function articleUrl(key) { return location.origin + location.pathname + '?doc=' + encodeURIComponent(key); }
  function chkUrl(id) { return location.origin + location.pathname + '?chk=' + encodeURIComponent(id); }
  function caseUrl(id) { return location.origin + location.pathname + '?case=' + encodeURIComponent(id); }
  function copyArticleText(key) {
    var it = BY[key]; if (!it) return;
    var tx = docLabel(it) + (it.a.title ? ' ' + it.a.title : '') + '\n' + (it.a.text || '') + '\n\n— 서면아이파크 관리규약 법전 · ' + docLabel(it) + ' (' + articleUrl(key) + ')';
    copyText(tx).then(function (ok) { toast(ok ? '원문을 복사했어요' : '복사하지 못했어요'); });
  }
  function copyCheckSummary(id) {
    var c = CHECK_BY_ID[id]; if (!c) return;
    var refs = [];
    arr(c.bylaw).forEach(function (b) { refs.push('관리규약 제' + b.replace('의', '조의') + '조'); });
    arr(c.law).forEach(function (k) { var it = BY[k]; if (it) refs.push(DOCS[it.p].short + ' ' + docNoText(it)); });
    var lines = ['【대조 체크】 ' + c.title, '판정: ' + c.verdict, String(c.summary || '').trim()];
    if (arr(c.points).length) lines.push('· ' + c.points.join('\n· '));
    var an = c.analysis || {};
    if (arr(an.action).length) lines.push('실무 포인트: ' + an.action.join(' '));
    if (refs.length) lines.push('근거: ' + refs.slice(0, 8).join(' · '));
    lines.push('— 서면아이파크 관리규약 법전 · ' + chkUrl(id));
    copyText(lines.join('\n')).then(function (ok) { toast(ok ? '요약을 복사했어요' : '복사하지 못했어요'); });
  }
  function copyReviewSummary() {
    var r = S.review.result; if (!r) return;
    var lines = ['【서면아이파크 회의자료 검토】' + (S.review.fileName ? ' — ' + S.review.fileName : ''), '종합: 위배 위험 ' + r.counts['위배 위험'] + '건 · 절차 보완 ' + r.counts['절차 보완'] + '건 · 법 우선 ' + r.counts['법 우선'] + '건 · 조건부 ' + r.counts['조건부'] + '건 · 주의 ' + r.counts['적합 주의'] + '건'];
    r.findings.forEach(function (f, i) {
      lines.push('\n[' + (i + 1) + '] [' + f.verdict + '] ' + f.title);
      lines.push('  · 근거 문장: ' + f.excerpt);
      lines.push('  · ' + f.summary);
      if (f.refsText) lines.push('  · 근거: ' + f.refsText);
    });
    lines.push('\n[문제가 없더라도 확인할 잠재 쟁점]');
    r.potential.forEach(function (p) { lines.push('  · ' + p.title + ' — ' + p.text); });
    if (r.proof) {
      var pc = r.proof.counts;
      lines.push('\n[문장·맞춤법·오타 점검] ' + r.proof.total + '건 — 맞춤법·용어 ' + pc.spelling + ' · 조사 ' + pc.josa + ' · 띄어쓰기 ' + pc.spacing + ' · 어색한 문장 ' + pc.style + ' · 표기·오타 ' + pc.typo);
      r.proof.issues.slice(0, 8).forEach(function (x) { lines.push('  · [' + PF_CATS[x.cat] + '] ' + (x.pre + x.hit + x.post).replace(/\s+/g, ' ').trim() + ' → ' + x.fix); });
    }
    lines.push('— 서면아이파크 관리규약 법전 · 회의 검토 (참고용, 최종 확인은 전문가·관할관청)');
    copyText(lines.join('\n')).then(function (ok) { toast(ok ? '검토 요약을 복사했어요' : '복사하지 못했어요'); });
  }

  /* ── 회의 검토 (100% 브라우저 규칙 엔진) ───────── */

  // 규칙: {id, check, kw: [ [필수 키워드 그룹들...] ], any: [], re, boost}
  var RULES = [
    { id: 'r-ltf-use', check: 'chk-longterm-fund-use', kw: ['장기수선충당금', '일반\\s?수선|도배|도장|도색|복도|보수|교체|공사|누수|타일|방수'] },
    { id: 'r-ltf-general', check: 'chk-longterm-fund-use', kw: ['장기수선충당금', '일반\\s?수선'] , note: '일반 수선은 장기수선계획 항목인지 먼저 확인' },
    { id: 'r-ltf-gap', check: 'chk-longterm-plan', kw: ['장기수선충당금', '장기수선계획.{0,8}(없|미포함|미수립)|계획서에\\s?없|검토.{0,6}하지\\s?않'] },
    { id: 'r-ltf-emg', check: 'chk-longterm-fund-emergency', kw: ['장기수선충당금', '긴급|천재지변|재해|옥상|누수'] },
    { id: 'r-lt-plan', check: 'chk-longterm-plan', kw: ['장기수선계획', '수립|검토|조정|변경'] },
    { id: 'r-ltf-disc', check: 'chk-longterm-fund-disclosure', kw: ['장기수선충당금', '적립|잔액|현황|공개'] },
    { id: 'r-mgr-recontract', check: 'chk-manager-recontract', kw: ['재계약', '관리업체|주택관리업자|청소|경비|미화|용역|기존\\s?사업자|기존\\s?업체'] },
    { id: 'r-mgr-recontract2', check: 'chk-manager-recontract', kw: ['기존\\s?(업체|사업자|용역)', '재계약|수의계약|실적\\s?평가'] },
    { id: 'r-private', check: 'chk-private-contract', kw: ['수의계약|임의계약'] },
    { id: 'r-private-amt', check: 'chk-private-contract', kw: ['(?:[1-9]|\\d{2,3}|[0-9],\\d{3})\\s*(?:만원|원)', '견적|수의계약|공사|용역'] },
    { id: 'r-fail-bid', check: 'chk-bid-validity', kw: ['유찰|재공고|입찰\\s?무효|협의|우선협상'] },
    { id: 'r-bid-open', check: 'chk-bid-open', kw: ['입찰\\s?(공고|참가|참여)|공개경쟁입찰|제한경쟁입찰|전자입찰'] },
    { id: 'r-qual', check: 'chk-qualified-eval', kw: ['적격심사|평가위원|배점|최저가|최고가'] },
    { id: 'r-unfair', check: 'chk-bid-unfair', kw: ['담합|사전\\s?접촉|회유|향응|금품|청탁|입찰\\s?정보|식사|골프'] },
    { id: 'r-mgr-select', check: 'chk-manager-selection', kw: ['주택관리업자|관리업체|위탁관리업체|관리주체\\s?선정'] },
    { id: 'r-reduced-quorum', check: 'chk-bid-reduced-quorum', kw: ['과반수에\\s?미달|의견\\s?청취|구성원\\s?과반수\\s?미달'] },
    { id: 'r-rep-elect', check: 'chk-rep-election-quorum', kw: ['동별\\s?대표자', '선출|선거(?!구)|당선'] },
    { id: 'r-officer', check: 'chk-officer-election', kw: ['회장|감사|이사', '선출|호선|선거|당선'] },
    { id: 'r-rep-dismiss', check: 'chk-rep-dismiss', kw: ['해임', '동별\\s?대표자|대표자|임원|회장|감사'] },
    { id: 'r-rep-dismiss2', check: 'chk-rep-dismiss', kw: ['해임', '발의|소명|소명자료|투표'] },
    { id: 'r-vacancy', check: 'chk-vacancy-election', kw: ['보궐선거|재선거|궐위|사퇴'] },
    { id: 'r-term', check: 'chk-rep-term', kw: ['임기|중임|연임|3선|4선'] },
    { id: 'r-disq', check: 'chk-rep-disqualify', kw: ['결격|피선거권|당연\\s?퇴임|범죄\\s?경력'] },
    { id: 'r-ratio', check: 'chk-district-ratio', kw: ['선거구', '세대수|비례|조정|획정'] },
    { id: 'r-election-com', check: 'chk-election-committee', kw: ['선거관리위원회|선관위', '구성|위촉|모집|추첨|정원'] },
    { id: 'r-evote', check: 'chk-e-voting', kw: ['전자투표|온라인\\s?투표|모바일\\s?투표'] },
    { id: 'r-council-quorum', check: 'chk-council-quorum', kw: ['입주자대표회의|입대의', '찬성|정족수|가결|부결|과반|출석'] },
    { id: 'r-council-quorum2', check: 'chk-council-quorum', kw: ['위임|대리|서면\\s?결의|서면\\s?동의|출석'] },
    { id: 'r-notice', check: 'chk-council-notice', kw: ['회의', '소집|개최\\s?\\d+일|\\d+일\\s?전.{0,10}(게시|공고|통지)|공고일|통지일|소집\\s?공고'] },
    { id: 'r-agenda', check: 'chk-agenda-missing', kw: ['안건|의안', '추가|변경|기타\\s?사항|상정'] },
    { id: 'r-reconsider', check: 'chk-reconsider', kw: ['재심의|효력\\s?정지'] },
    { id: 'r-minutes', check: 'chk-minutes', kw: ['회의록', '작성|공개|게시|서명|보관'] },
    { id: 'r-minutes-access', check: 'chk-minutes-access', kw: ['회의록|자료|장부|서류', '열람|복사|공개\\s?요구|정보공개'] },
    { id: 'r-privacy', check: 'chk-minutes-privacy', kw: ['녹음|녹취|녹화|개인정보|가명|동호수|주민등록번호|연락처'] },
    { id: 'r-opcost', check: 'chk-operating-cost', kw: ['운영경비|직책\\s?수당|출석\\s?수당|식대|수당|회식|다과'] },
    { id: 'r-edu', check: 'chk-education', kw: ['윤리\\s?교육|운영\\s?교육|직무\\s?교육|교육\\s?이수'] },
    { id: 'r-conflict', check: 'chk-conflict', kw: ['겸임|이해\\s?충돌|회피|기피'] },
    { id: 'r-audit', check: 'chk-accounting-audit', kw: ['회계감사|외부\\s?감사|감사보고서|감사인'] },
    { id: 'r-budget', check: 'chk-fee-disclosure', kw: ['예산|결산|추가경정|변경\\s?승인'] },
    { id: 'r-misuse', check: 'chk-misappropriation', kw: ['관리비|잡수입|공금|예비비', '지원|지출|사용|집행|인출|이체|경조사|선물|회식|소송비|변호사|자문료'] },
    { id: 'r-misc', check: 'chk-misc-income', kw: ['잡수입|재활용|주차료|광고료|임대료\\s?수입|바자회|알뜰시장'] },
    { id: 'r-fee', check: 'chk-fee-disclosure', kw: ['관리비', '부과|고지서|연체료|가산금|체납|부과내역|관리비\\s?공개'] },
    { id: 'r-contract-open', check: 'chk-records-access', kw: ['계약서|도급계약|견적서|평가표|입찰서', '공개|열람|복사|보관'] },
    { id: 'r-defect', check: 'chk-defect-bond', kw: ['하자보수보증금|하자보증금|하자보수\\s?보증'] },
    { id: 'r-child', check: 'chk-childcare', kw: ['어린이집|보육시설|임차인\\s?선정|위탁체'] },
    { id: 'r-comm', check: 'chk-community-facility', kw: ['주민공동시설|커뮤니티|헬스장|골프장|독서실|탁구장|노인정|경로당|인근\\s?단지'] },
    { id: 'r-parking', check: 'chk-misc-income', kw: ['주차장', '임대|개방|공동이용|위탁|요금'] },
    { id: 'r-noise', check: 'chk-floor-noise', kw: ['층간소음|소음|윗집|뛰는\\s?소리'] },
    { id: 'r-smoke', check: 'chk-smoke', kw: ['간접흡연|흡연|담배|베란다\\s?흡연'] },
    { id: 'r-home', check: 'chk-safety-insurance', kw: ['홈네트워크|지능형|월패드|CCTV|출입\\s?통제'] },
    { id: 'r-harass', check: 'chk-harassment', kw: ['괴롭힘|폭언|폭행|모욕|갑질|경비원|미화원'] },
    { id: 'r-interfere', check: 'chk-manager-interference', kw: ['부당\\s?간섭|관리소장|관리사무소장|관리주체', '지시|명령|해임\\s?요구|교체|간섭|업무'] },
    { id: 'r-board-interfere', check: 'chk-board-interference', kw: ['입주자대표회의|입대의', '부당\\s?간섭|특정\\s?업체|직접\\s?지시|업체를?\\s?지정|업무를?\\s?직접'] },
    { id: 'r-bylaw', check: 'chk-bylaw-amendment', kw: ['관리규약', '개정|제정|변경|공포'] },
    { id: 'r-mgmt-change', check: 'chk-management-change', kw: ['자치관리|위탁관리', '변경|전환|결정'] },
    { id: 'r-safety', check: 'chk-safety-insurance', kw: ['안전관리계획|안전점검|화재보험|시설물사고|보험\\s?가입|재난'] },
    { id: 'r-penalty', check: 'chk-penalty-rule', kw: ['벌칙|위반금|경고문|과태료|질서\\s?문란'] },
    { id: 'r-commu', check: 'chk-misc-income', kw: ['공동체\\s?활성화|부녀회|노인회|자생단체|동호회', '지원|지원금|비용|사업비'] },
    { id: 'r-records', check: 'chk-records-list', kw: ['보관|보존|자료의\\s?종류|설계도서|준공도면|장부'] }
  ];

  var POTENTIAL_DEFAULT = [
    { title: '의결 정족수와 성원 확인', text: '입대의는 구성원 과반수 찬성(14명 중 8명 이상), 동대표 선거·해임은 선거구 전체 입주자등 과반수 투표가 필요합니다. 출석·찬성 수와 위임·서면 표가 섞이지 않았는지 확인하세요.', check: 'chk-council-quorum' },
    { title: '사전 공고 5일과 안건 범위', text: '회의 5일 전 일시·장소·안건 요약본을 통지·게시해야 하며, 공고에 없는 안건이나 ‘기타 안건’으로 처리한 의결은 무효 위험이 있습니다.', check: 'chk-council-notice' },
    { title: '이해관계자 회피·기피', text: '사업자 선정 평가에 계약·영업·친인척 등 이해관계가 있는 구성원이 참여하지 않았는지, 특정 업체와의 사전 접촉이 없었는지 확인하세요.', check: 'chk-bid-unfair' },
    { title: '계약 방법과 금액 기준', text: '경쟁입찰이 원칙입니다. 수의계약은 500만원 이하(2인 이상 견적), 2회 유찰, 긴급 등 별표2 사유에 한정되고 계약 전 입대의 의결이 필요합니다.', check: 'chk-private-contract' },
    { title: '예산·비목과 증빙', text: '승인된 예산의 비목·한도 안인지, 견적서·세금계산서·정산서가 갖춰졌는지 확인하세요. 총무이사·회장 수당 등 운영경비는 규약 한도를 넘길 수 없습니다.', check: 'chk-operating-cost' },
    { title: '기록·공개와 재심의', text: '회의록은 7일 내 통보·7일 이상 공개, 계약서는 체결 1개월 내 공개 대상입니다. 위법 의결은 입주자 30인·감사·관리주체의 재심의 요청으로 효력이 정지될 수 있습니다.', check: 'chk-minutes' }
  ];

  function splitSentences(text) {
    return String(text || '').replace(/\r/g, '').split(/\n+|(?<=[.!?])\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function matchRule(rule, text, lower) {
    if (!rule.kw) return null;
    for (var i = 0; i < rule.kw.length; i++) {
      var m = lower.match(new RegExp(rule.kw[i], 'i'));
      if (!m) return null;
    }
    return lower.match(new RegExp(rule.kw[0], 'i'));
  }
  function excerptFor(rule, sentences, text) {
    var best = '', bestSc = -1;
    sentences.forEach(function (s) {
      var sc = 0;
      rule.kw.forEach(function (g, gi) { if (new RegExp(g, 'i').test(s)) sc += (gi === 0 ? 1 : 2); });
      if (sc === 0) return;
      if (s.length >= 18) sc += 0.4;
      if (/\d/.test(s)) sc += 0.3;
      if (sc > bestSc || (sc === bestSc && s.length > best.length)) { bestSc = sc; best = s; }
    });
    return best || clipTx(text, 120);
  }
  function highlightExcerpt(sentence, rule) {
    var terms = [];
    rule.kw.forEach(function (g) { g.split('|').forEach(function (w) { var ww = w.replace(/\\s\?/g, ' ').replace(/[\\()]/g, '').trim(); if (ww && terms.indexOf(ww) === -1) terms.push(ww); }); });
    var t = sentence;
    terms.sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < terms.length; i++) {
      var re = new RegExp(reEsc(terms[i]), 'i');
      if (re.test(t)) return t.replace(re, function (m) { return '⟦' + m + '⟧'; });
    }
    return t;
  }
  /* ── 문장·맞춤법·오타 점검 (100% 브라우저 규칙 엔진) ── */
  var PF_CATS = { spelling: '맞춤법·용어', josa: '조사', spacing: '띄어쓰기', style: '어색한 문장', typo: '표기·오타' };
  var PF_FILTERS = [
    { key: 'all', label: '전체' },
    { key: 'spelling', label: '맞춤법·용어' },
    { key: 'josa-spacing', label: '조사·띄어쓰기' },
    { key: 'style', label: '어색한 문장' },
    { key: 'typo', label: '표기·오타' }
  ];
  var PF_CAP = { spelling: 14, josa: 8, typo: 8, style: 5, spacing: 5 };
  var PF_SPELLING = [
    { id: 'myeochil', re: /몇일/g, sub: '며칠', why: '‘며칠’이 맞는 표기예요.' },
    { id: 'dwaet', re: /됬/g, sub: '됐', why: '‘되었다’의 준말은 ‘됐’이에요.' },
    { id: 'andwaeyo', re: /안되요/g, sub: '안 돼요', why: '‘되어요’의 준말은 ‘돼요’라 ‘안 돼요’로 써요.' },
    { id: 'andwaesseo', re: /안되서/g, sub: '안 돼서', why: '‘되어서’의 준말은 ‘돼서’라 ‘안 돼서’로 써요.' },
    { id: 'dwaeyo', re: /(?<!안)되요/g, sub: '돼요', why: '‘되어요’의 준말은 ‘돼요’예요.' },
    { id: 'dwaeseo', re: /(?<!안)되서/g, sub: '돼서', why: '‘되어서’의 준말은 ‘돼서’예요.' },
    { id: 'andoemnida', re: /안됍니다|안됨니다/g, sub: '안 됩니다', why: '‘되다’ 활용은 ‘됩니다’가 맞아요.' },
    { id: 'andeutdwa', re: /않되/g, sub: '안 돼', why: '부정은 ‘안 돼’로 써요(‘않’은 ‘않다’에만).' },
    { id: 'halkke', re: /할께/g, sub: '할게', why: '‘-ㄹ게’는 받침 없이 ‘할게’로 써요.' },
    { id: 'hallyeogo', re: /할려(고|는|면)/g, sub: function (m, t) { return '하려' + t; }, why: '‘하려고·하려는·하려면’이 맞아요.' },
    { id: 'gariki', re: /가르키/g, sub: '가리키', why: '손가락으로 가리킬 때는 ‘가리키다’예요.' },
    { id: 'yeokhal', re: /역활/g, sub: '역할', why: '맡은 구실은 ‘역할(役割)’이에요.' },
    { id: 'eoieop', re: /어의없/g, sub: '어이없', why: '‘어이없다’가 맞는 표기예요.' },
    { id: 'huihan', re: /희안/g, sub: '희한', why: '‘희한하다’가 맞는 표기예요.' },
    { id: 'seolleim', re: /설레임/g, sub: '설렘', why: '‘설레다’의 명사형은 ‘설렘’이에요.' },
    { id: 'oraenman', re: /오랫만/g, sub: '오랜만', why: '‘오랜만’이 맞는 표기예요.' },
    { id: 'waenman', re: /왠만/g, sub: '웬만', why: '‘웬만하면’의 ‘웬만’이 맞아요.' },
    { id: 'wenji', re: /웬지/g, sub: '왠지', why: '‘왜인지’가 줄어든 말은 ‘왠지’예요.' },
    { id: 'waenil', re: /왠일/g, sub: '웬일', why: '뜻밖의 일은 ‘웬일’이에요.' },
    { id: 'geumsae', re: /금새/g, sub: '금세', why: '‘금시에’가 줄어든 말은 ‘금세’예요.' },
    { id: 'baraeyo', re: /바래(요|서|고|면)/g, sub: function (m, t) { return '바라' + t; }, why: '바랄 때는 ‘바라다’를 써요(“바래다”는 색이 바랄 때).' },
    { id: 'baraetda', re: /바랬/g, sub: '바랐', why: '‘바랐다’가 맞는 표기예요.' },
    { id: 'baraem', re: /바램/g, sub: '바람', why: '‘바라다’의 명사형은 ‘바람’이에요.' },
    { id: 'gaetsu', re: /갯수/g, sub: '개수', why: '수를 세는 말은 ‘개수’예요.' },
    { id: 'irirhi', re: /일일히/g, sub: '일일이', why: '‘일일이’(한 가지씩 모두)가 맞아요.' },
    { id: 'hemae', re: /헤메/g, sub: '헤매', why: '‘헤매다’가 맞는 표기예요.' },
    { id: 'chireu', re: /치루(다|지|고|게|면|어|었|는|세요)/g, sub: function (m, t) { return '치르' + t; }, why: '‘치르다’가 맞는 표기예요.' },
    { id: 'bwoeyo', re: /뵈요/g, sub: '봬요', why: '‘뵈어요’의 준말은 ‘봬요’예요.' },
    { id: 'seolgeoji', re: /설겆이/g, sub: '설거지', why: '‘설거지’가 맞는 표기예요.' },
    { id: 'geureomeurosseo', re: /그러므로써/g, sub: '그러므로', why: '이유를 이을 때는 ‘그러므로’예요.' },
    { id: 'suseonchungdang', re: /(?<!장기)수선충당금/g, sub: '장기수선충당금', why: '공동주택관리법 용어는 ‘장기수선충당금’이에요.' },
    { id: 'geumil', re: /(?<![가-힣])금일/g, sub: '오늘', why: '공고문에서는 ‘오늘’이 더 분명하게 읽혀요.' },
    { id: 'geumbeon', re: /(?<![가-힣])금번/g, sub: '이번', why: '공고문에서는 ‘이번’이 더 자연스러워요.' },
    { id: 'chahwu', re: /(?<![가-힣])차후/g, sub: '향후', why: '‘앞으로’라는 뜻은 ‘향후’로 쓰면 분명해요.' },
    { id: 'myeongil', re: /(?<![가-힣])명일/g, sub: '내일', why: '공고문에서는 ‘내일’이 더 분명해요.' },
    { id: 'jagil', re: /(?<![가-힣])작일/g, sub: '어제', why: '공고문에서는 ‘어제’가 더 분명해요.' },
    { id: 'ikil', re: /(?<![가-힣])익일/g, sub: '다음 날', why: '‘익일’보다 ‘다음 날’이 읽기 쉬워요.' },
    { id: 'geumju', re: /(?<![가-힣])금주/g, sub: '이번 주', why: '‘이번 주’로 풀어 쓰면 분명해요.' },
    { id: 'chaju', re: /(?<![가-힣])차주/g, sub: '다음 주', why: '‘다음 주’로 풀어 쓰면 분명해요.' },
    { id: 'geumnyeon', re: /(?<![가-힣])(금년도|금년)/g, sub: '올해', why: '공고문에서는 ‘올해’가 더 분명해요.' },
    { id: 'danghae', re: /당해\s?(연도|사업|기간|호|물건|구역|단지)/g, sub: function (m, t) { return '해당 ' + t; }, why: '법령·공문에서도 ‘해당’으로 바꿔 쓰기 쉬워요.' },
    { id: 'yugwol', re: /육월/g, sub: '유월', why: '6월은 읽을 때도 ‘유월’이에요.' },
    { id: 'duljjae', re: /두째/g, sub: '둘째', why: '차례는 ‘둘째’가 맞아요.' },
    { id: 'setjjae', re: /세째/g, sub: '셋째', why: '차례는 ‘셋째’가 맞아요.' },
    { id: 'netjjae', re: /네째/g, sub: '넷째', why: '차례는 ‘넷째’가 맞아요.' },
    { id: 'yeoteun', re: /여튼/g, sub: '어쨌든', why: '‘어쨌든’이 맞는 표기예요.' },
    { id: 'gongdongjutaek', re: /공동주택\s관리법/g, sub: '공동주택관리법', why: '법률 이름은 띄어 쓰지 않아요.' },
    { id: 'bugagachise', re: /부과\s?가치세/g, sub: '부가가치세', why: '세금 이름은 ‘부가가치세’예요.' },
    { id: 'bansdeut', re: /반듯이(?=\s?(?:해야|해|하|할|지켜|확인|이행|처리|제출))/g, sub: '반드시', why: '틀림없이 꼭 해야 할 때는 ‘반드시’예요.' },
    { id: 'saryodoenda', re: /사료된다/g, sub: '판단된다', why: '‘사료된다’보다 ‘판단된다’가 분명해요.' },
    { id: 'gyeoljae-pay', re: /(?:비용|대금|요금|관리비|공사비|물품|카드|계약금|잔금|납부|지급|지불|금액)(?:을|를|의|은|는|에|로|과|와|·|\s){0,4}결재/g, sub: function (m) { return m.replace(/결재$/, '결제'); }, why: '돈을 내는 일은 ‘결제’, 서류를 승인하는 일은 ‘결재’예요.' },
    { id: 'gyeoljae-doc', re: /(?:서류|문서|안건|보고서|기안|결의서|품의서|계약서|회의록)(?:을|를|의|은|는|에|로|과|와|·|\s){0,4}결제/g, sub: function (m) { return m.replace(/결제$/, '결재'); }, why: '서류를 승인하는 일은 ‘결재’예요.' },
    { id: 'bugwa-cost', re: /(?:관리비|연체료|과태료|사용료|수수료|요금|세금|벌금|부담금|비용|지연료)(?:을|를|의|은|는|도|만|에|로)?\s*부가(?=하|되|된|될|할|하여|해서|하는|의|를|으로|로|,|\.|\s|$)/g, sub: function (m) { return m.replace(/부가$/, '부과'); }, why: '요금·벌칙을 매길 때는 ‘부과’예요.' },
    { id: 'iljeol', re: /일체\s?(?=금지|불가|없|않|못|허용되지|할 수 없)/g, sub: '일절 ', why: '‘전혀’라는 뜻으로 부정과 쓸 때는 ‘일절’이에요.' },
    { id: 'eurosseo', re: /(?:입주민|입주자|구성원|대표|위원|관리인|직원|소장|회장|감사|이사|사람|개인|법인|회사)으로써/g, sub: function (m) { return m.replace(/으로써$/, '으로서'); }, why: '자격·지위를 나타낼 때는 ‘으로서’예요.' },
    { id: 'teullida', re: /(?:총액|금액|면적|일정|기한|인원|수치|내용|결과)(?:이|가|은|는|도)?\s?틀립니다/g, sub: function (m) { return m.replace(/틀립니다$/, '다릅니다'); }, why: '비교해서 서로 같지 않다는 ‘다릅니다’예요.' }
  ];
  var PF_SPACING = [
    { id: 'su-it', re: /((?:[가-힣]{0,2}(?:할|될))?수)\s?(있|없)(어서|으며|어도|으므로|지만|습니다|습니까|도록|으면|어야|네요|음|기|다|는|어|고|지|을|었|겠|네|죠|게)?/g, sub: function (m, a, b, c) { var pre = a.length > 1 && /(할|될)수$/.test(a) ? a.replace(/수$/, ' 수') : a; return pre + ' ' + b + (c || ''); }, why: '‘-ㄹ 수 있다/없다’는 띄어 써요.' },
    { id: 'halgeot', re: /(할|될|하는|한|된|되는|있는|없는|아닌|같은|따른|위한|대한|정한|정하는)것(?=[은는이가을를도만의에으로]|$)/g, sub: function (m, a) { return a + ' 것'; }, why: '의존 명사 ‘것’은 띄어 써요.' },
    { id: 'halttae', re: /(할|될|있을|없을|그럴|이럴|저럴|하는|되는|있는|없는)때(?=[까지는도만에,\s.]|$)/g, sub: function (m, a) { return a + ' 때'; }, why: '의존 명사 ‘때’는 띄어 써요.' },
    { id: 'e-ttara', re: /(?<=[가-힣])(에따라|에따른|에대한|에대해|에의한|에의거|에관한|에비추어|에관하여|에의하여|에따라서)/g, sub: function (m) { return m.replace(/^에/, '에 '); }, why: '조사 ‘에’ 뒤의 말은 띄어 써요.' },
    { id: 'baetang', re: /(바탕으로|근거로|기준으로|토대로|중심으로)한(?=[\s가-힣]|$)/g, sub: function (m, a) { return a + ' 한'; }, why: '‘바탕으로 한’처럼 띄어 써요.' },
    { id: 'haneun-ba', re: /(하는|한|된|있는|없는)바(?=[와과\s,.]|$)/g, sub: function (m, a) { return a + ' 바'; }, why: '의존 명사 ‘바’는 띄어 써요.' },
    { id: 'hal-ppun', re: /(할|될|한|된|하는|되는)뿐/g, sub: function (m, a) { return a + ' 뿐'; }, why: '의존 명사 ‘뿐’은 띄어 써요.' },
    { id: 'ya-hal', re: /(해야|되어야|하여야|어야|여야)할(?=[\s가-힣]|$)/g, sub: function (m, a) { return a + ' 할'; }, why: '‘되어야 할/해야 할’처럼 띄어 써요.' },
    { id: 'hal-tende', re: /(할|될|일|볼|갈|올|드릴|하실|되실)텐데/g, sub: function (m, a) { return a + ' 텐데'; }, why: '의존 명사 ‘터’가 들어간 ‘텐데’는 띄어 써요.' },
    { id: 'deung', re: /(하는|되는|있는|없는|한|된|할|될|및|또는|그리고)등(?=[\s,.)]|$)/g, sub: function (m, a) { return a + ' 등'; }, why: '‘등’은 앞말과 띄어 써요.' },
    { id: 'gyeongu', re: /(할|될|있을|없을|그럴|이럴)경우/g, sub: function (m, a) { return a + ' 경우'; }, why: '의존 명사 ‘경우’는 띄어 써요.' },
    { id: 'i-gyeongu', re: /(^|[\s(])(이|그|저|어떤|모든|해당)경우(?=[\s,.)에은는를의도]|$)/g, sub: function (m, p, a) { return p + a + ' 경우'; }, why: '‘이 경우’처럼 띄어 써요.' },
    { id: 'pil-yo', re: /(할|될|있을|없을)필요(?=[\s가-힣]|$)/g, sub: function (m, a) { return a + ' 필요'; }, why: '‘할 필요’처럼 띄어 써요.' },
    { id: 'yejeong', re: /(할|될|있을|없을)예정(?=[은는이가을를도에,\s.]|$)/g, sub: function (m, a) { return a + ' 예정'; }, why: '‘할 예정’처럼 띄어 써요.' },
    { id: 'hal-noun', re: /할(권리|권한|자격|의무|책임|방침|기준|원칙|내용|사항|금액|기간|절차|방법|대상|범위)(?=[은는이가을를도에,\s.]|$)/g, sub: function (m, a) { return '할 ' + a; }, why: '‘할 내용·할 사항’처럼 띄어 써요.' },
    { id: 'jung', re: /(공사|작업|점검|회의|진행|운영|시공|보수|교체|도장|도배|방수|단속|조사)중(?=[에은는이가을를,\s.]|$)/g, sub: function (m, a) { return a + ' 중'; }, why: '‘공사 중’처럼 띄어 써요.' },
    { id: 'yak-num', re: /약(?=\d)/g, sub: '약 ', why: '‘약 50명’처럼 ‘약’ 뒤는 띄어 써요.' },
    { id: 'jung-ui-hana', re: /중의하나/g, sub: '중의 하나', why: '‘중의 하나’로 띄어 써요.' }
  ];
  var PF_STYLE = [
    { id: 'double-passive', re: /(되어지는|되어진다|되어진|되어질|되어지고|되어지면|되어지지|되어져|되어짐|되어지다|되어지며|되어지도록|되어지기|되어졌|되어지므로|되어지지만|되어지면서)/g, sub: function (m) { var map = { '되어지는': '되는', '되어진다': '된다', '되어진': '된', '되어질': '될', '되어지고': '되고', '되어지면': '되면', '되어지지': '되지', '되어져': '되어', '되어짐': '됨', '되어지다': '되다', '되어지며': '되며', '되어지도록': '되도록', '되어지기': '되기', '되어졌': '됐', '되어지므로': '되므로', '되어지지만': '되지만', '되어지면서': '되면서' }; return map[m] || '되어'; }, why: '‘되어지다’는 이중 피동이에요. ‘되다’ 하나로 쓰면 돼요.' },
    { id: 'double-passive2', re: /(보여지는|보여진다|보여진|보여질|보여지고|보여지면|보여지지|보여져|보여짐|보여지다|보여졌|쓰여진|쓰여지는|쓰여지고|쓰여졌)/g, sub: function (m) { var map = { '보여지는': '보이는', '보여진다': '보인다', '보여진': '보인', '보여질': '보일', '보여지고': '보이고', '보여지면': '보이면', '보여지지': '보이지', '보여져': '보여', '보여짐': '보임', '보여지다': '보이다', '보여졌': '보였', '쓰여진': '쓴', '쓰여지는': '쓰이는', '쓰여지고': '쓰이고', '쓰여졌': '쓰였' }; return map[m] || '보여'; }, why: '‘보여지다·쓰여지다’는 이중 피동이에요. ‘보이다·쓰이다’로 쓰면 돼요.' },
    { id: 'gwaban', re: /과반수\s?이상/g, sub: '과반수', why: '‘과반수’가 이미 ‘절반을 넘는 수’라는 뜻이에요. ‘과반수’ 또는 ‘절반 이상’ 중 하나만 쓰세요.' },
    { id: 'miri-sajeon', re: /미리\s?사전/g, sub: '미리', why: '‘사전’에 이미 ‘미리’라는 뜻이 있어요.' },
    { id: 'dasi-jae', re: /다시\s?재(?=검토|심의|확인|시행|검사|검증|안내|공고|발송|통보|측정|산정)/g, sub: '다시', why: '‘다시’와 ‘재(再)’가 같은 뜻을 두 번 쓰고 있어요.' },
    { id: 'chajja', re: /재차\s?재/g, sub: '재차', why: '‘재차’와 ‘재’가 겹쳐요.' },
    { id: 'choecho', re: /가장\s?최초/g, sub: '최초', why: '‘최초’에 이미 ‘가장’의 뜻이 들어 있어요.' },
    { id: 'yeokjeonap', re: /역전\s?앞/g, sub: '역전', why: '‘역전’이 이미 ‘앞’이라는 뜻이에요.' },
    { id: 'gigan-dongan', re: /((?:\d+|몇)\s?(?:일|주|개월|년|시간)\s?)기간\s?동안/g, sub: function (m, a) { return a + '동안'; }, why: '‘3일 기간 동안’은 ‘3일 동안’으로 간단히 써요.' },
    { id: 'sanggi-wi', re: /상기의?\s?위/g, sub: '위', why: '‘상기’와 ‘위’가 겹쳐요.' },
    { id: 'bon-dangsa', re: /본\s?당사/g, sub: '당사', why: '‘본’과 ‘당사’가 겹쳐요.' },
    { id: 'maemada', re: /(매번|각각|매일|매회|수시로)마다/g, sub: function (m, a) { return a; }, why: '‘매일·매번·각각’에 이미 ‘마다’의 뜻이 들어 있어요.' },
    { id: 'yak-yeo', re: /약\s?(\d[\d,]*)\s?여(?=\s?(?:명|개|건|일|곳|호|원|만원|%|층|회))/g, sub: function (m, n) { return n + '여'; }, why: '‘약’과 ‘여’를 같이 쓰면 겹쳐요. ‘50여 명’처럼 하나만 쓰세요.' },
    { id: 'e-isseoseo', re: /에\s?있어서/g, sub: '에서', why: '‘~에 있어서’보다 ‘~에서’가 자연스러워요.' },
    { id: 'dup-word', re: /(^|[\s(\["'“‘])(의|에|을|를|이|가|은|는|과|와|도|로|으로)\s+\2(?=[\s.,)\]"'”’]|$)/g, sub: function (m, p, w) { return p + w; }, why: '같은 조사가 두 번 이어져 있어요.' }
  ];
  var PF_JOSA_SKIP = { '평가': 1, '참가': 1, '국가': 1, '작가': 1, '전문가': 1, '증가': 1, '농가': 1, '단가': 1, '정가': 1, '원가': 1, '물가': 1, '상가': 1, '첨가': 1, '감가': 1, '인가': 1, '불가': 1, '출가': 1, '강가': 1, '민가': 1, '고가': 1, '저가': 1, '반가': 1, '화가': 1, '대가': 1, '시가': 1, '주가': 1, '세가': 1, '차가': 1, '도가': 1, '소가': 1, '교가': 1, '개가': 1, '입가': 1, '목가': 1, '선가': 1, '연가': 1, '월가': 1, '초가': 1, '최고가': 1, '최저가': 1, '적정가': 1, '감정가': 1, '시중가': 1, '공시가': 1, '표준가': 1, '공급가': 1, '매입가': 1, '분양가': 1, '추정가': 1, '예정가': 1, '낙찰가': 1, '입찰가': 1, '음악가': 1, '예술가': 1, '효과': 1, '부과': 1, '치과': 1, '내과': 1, '외과': 1, '소아과': 1, '총무과': 1, '관리과': 1, '세무과': 1, '회계과': 1, '주민과': 1, '복지과': 1, '건설과': 1, '교통과': 1, '환경과': 1, '위생과': 1, '공원과': 1, '이과': 1, '제과': 1, '결과': 1, '마을': 1, '가을': 1, '고을': 1, '나은': 1, '지은': 1, '모은': 1, '이은': 1, '그은': 1 };
  var PF_NEUN_VERB = /(있|없|받|찾|갖|맡|먹|들|잡|담|감|닫|닦|붙|앉|읽|남|심|품|믿|접|씹|얹|얽|솟|좇|쫓|긋|낫|붓|잇|젓|긷|듣|걷|묻|싣|짓|깎|꺾|섞|밟|핥|훑|읊|갚|빚|좁|굽|줍|곱|눕|엎|깁|돕|놓|낳|넣|쌓)$/;
  var PF_JOSA_RE = /([가-힣]{2,})(을|를|이|가|은|는|과|와)(?=[\s.,·:;!?'"”’)\]】(\[「『]|$)/g;
  function pfHasBatchim(word) { var c = word.charCodeAt(word.length - 1) - 0xAC00; return c >= 0 && c < 11172 && (c % 28) !== 0; }
  var PF_JOSA_SUFFIX = Object.keys(PF_JOSA_SKIP);
  function pfJosaSkip(word) { for (var i = 0; i < PF_JOSA_SUFFIX.length; i++) { var s = PF_JOSA_SUFFIX[i]; if (word.length >= s.length && word.slice(-s.length) === s) return true; } return false; }
  function pfDays(y, m) { if (m === 2) return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 29 : 28; return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 0; }
  function pfSentenceSpan(text, idx) {
    var s = idx, e = idx, n = text.length;
    while (s > 0) { var c = text.charAt(s - 1); if (c === '\n' || /[.!?]/.test(c)) break; s--; }
    while (e < n) { var ch = text.charAt(e); if (ch === '\n') break; e++; if (/[.!?]/.test(ch)) break; }
    return [s, e];
  }
  function pfContext(text, st, en) {
    var s = st, e = en, n = text.length, cutL = false, cutR = false;
    while (s > 0 && st - s < 40) { var c = text.charAt(s - 1); if (c === '\n' || /[.!?]/.test(c)) break; s--; }
    if (st - s >= 40) cutL = true;
    while (e < n && e - en < 44) { var ch = text.charAt(e); if (ch === '\n') break; e++; if (/[.!?]/.test(ch)) break; }
    if (e - en >= 44) cutR = true;
    var pre = text.slice(s, st).replace(/\s+/g, ' ').replace(/^\s+/, '');
    var post = text.slice(en, e).replace(/\s+/g, ' ').replace(/\s+$/, '');
    if (cutL) pre = '…' + pre; if (cutR) post = post + '…';
    return { pre: pre, hit: text.slice(st, en).replace(/\s+/g, ' '), post: post };
  }
  function pfSentences(text) {
    var out = [], re = /[^\n]+/g, lm;
    while ((lm = re.exec(text))) {
      var line = lm[0], base = lm.index, start = 0, i;
      for (i = 0; i <= line.length; i++) {
        var endHere = (i === line.length) || (/[.!?]/.test(line.charAt(i)) && (i + 1 === line.length || /\s/.test(line.charAt(i + 1))));
        if (!endHere) continue;
        var seg = line.slice(start, i < line.length ? i + 1 : i);
        var lead = seg.length - seg.replace(/^\s+/, '').length;
        var tx = seg.trim();
        if (tx) out.push({ s: tx, idx: base + start + lead });
        start = i + 1;
      }
    }
    return out;
  }
  function proofreadText(text) {
    var raw = String(text || '').replace(/\r/g, '');
    var buckets = { spelling: [], josa: [], spacing: [], style: [], typo: [] };
    var seen = {}, more = false;
    function add(cat, ruleId, st, en, fix, why) {
      if (fix === null || fix === undefined || fix === '') return;
      var sp = pfSentenceSpan(raw, st);
      var key = cat + '|' + ruleId + '|' + sp[0] + '-' + sp[1];
      if (seen[key]) return;
      seen[key] = 1;
      if (buckets[cat].length >= PF_CAP[cat]) { more = true; return; }
      var ctx = pfContext(raw, st, en);
      if (ctx.hit === fix) return;
      buckets[cat].push({ cat: cat, rule: ruleId, pre: ctx.pre, hit: ctx.hit, post: ctx.post, fix: fix, why: why || '', st: st, en: en, sst: sp[0], sen: sp[1] });
    }
    function scan(rules, cat) {
      rules.forEach(function (rule) {
        var re = rule.re; re.lastIndex = 0; var g = 0, m;
        while ((m = re.exec(raw)) && g++ < 5000) {
          if (!m[0].length) { re.lastIndex++; continue; }
          var fix = typeof rule.sub === 'function' ? rule.sub.apply(null, m) : rule.sub;
          var why = typeof rule.why === 'function' ? rule.why(m) : rule.why;
          if (fix !== m[0]) add(cat, rule.id, m.index, m.index + m[0].length, String(fix), why);
        }
      });
    }
    // 1) 맞춤법·용어
    scan(PF_SPELLING, 'spelling');
    // 2) 조사 받침
    (function () {
      var need = { '을': true, '를': false, '이': true, '가': false, '은': true, '는': false, '과': true, '와': false };
      var table = { '을': ['을', '를'], '를': ['을', '를'], '이': ['이', '가'], '가': ['이', '가'], '은': ['은', '는'], '는': ['은', '는'], '과': ['과', '와'], '와': ['과', '와'] };
      var re = new RegExp(PF_JOSA_RE.source, 'g'), m, g = 0;
      while ((m = re.exec(raw)) && g++ < 8000) {
        var word = m[1], j = m[2], st = m.index;
        if (PF_JOSA_SKIP[word] || pfJosaSkip(word + j)) continue;
        if (j === '는' && PF_NEUN_VERB.test(word)) continue;
        if (j === '이' && /[로서히]$/.test(word)) continue;
        var has = pfHasBatchim(word);
        if (has === need[j]) continue;
        var correct = table[j][has ? 0 : 1];
        add('josa', 'josa-' + j, st, st + word.length + 1, word + correct, '받침' + (has ? '이 있는' : '이 없는') + ' 말 뒤에는 ‘' + correct + '’' + (pfHasBatchim(correct) ? '을' : '를') + ' 써요.');
      }
    })();
    // 3) 띄어쓰기
    scan(PF_SPACING, 'spacing');
    // 4) 어색한 문장
    scan(PF_STYLE, 'style');
    (function () {
      var sentences = pfSentences(raw);
      // ~것 같습니다 남발
      var gt = raw.match(/것\s?같(?:습니다|아요|네요|음|다는|다고|으며|고)/g) || [];
      if (gt.length >= 2) {
        var gi = raw.search(/것\s?같(?:습니다|아요|네요|음|다는|다고|으며|고)/);
        add('style', 'gatseup', gi, gi + gt[0].length, '확실하게 단정', '‘~것 같습니다’가 ' + gt.length + '번 반복돼요. 확실한 내용은 ‘~입니다/~합니다’로 단정해 쓰면 더 분명해요.');
      }
      // ~할 것이며 반복
      var gm = raw.match(/것이며/g) || [];
      if (gm.length >= 3) {
        var gmi = raw.indexOf('것이며');
        add('style', 'geotimyeo', gmi, gmi + 3, '문장 나누기·연결어 정리', '‘~할 것이며’가 ' + gm.length + '번 반복돼요. 문장을 나누거나 다른 연결어로 정리해 보세요.');
      }
      // 지나치게 긴 문장
      var longN = 0;
      sentences.forEach(function (o) {
        if (longN >= 2) return;
        var s = o.s; if (s.length < 110) return;
        var commas = (s.match(/,/g) || []).length;
        var clauses = (s.match(/(?:하며|하고|이며|되고|하여|해서|거나|지만|는데|므로|면서|또는|및)/g) || []).length;
        if (commas < 2 && clauses < 3) return;
        longN++;
        add('style', 'long-sentence', o.idx, o.idx + Math.min(26, s.length), '두 문장으로 나누기', '한 문장이 ' + s.length + '자로 길어요. 문장을 둘로 나누면 읽기 쉬워요.');
      });
    })();
    // 5) 표기·오타
    (function () {
      var lines = raw.split('\n'), off = 0, bcount = 0, li, i;
      function tocLine(idx) {
        var a = raw.lastIndexOf('\n', idx - 1) + 1, b = raw.indexOf('\n', idx); if (b < 0) b = raw.length;
        var t = raw.slice(a, b);
        return /\s\d{1,3}\s*$/.test(t) && t.length < 140;
      }
      var pairs = [['(', ')'], ['[', ']'], ['{', '}'], ['「', '」'], ['『', '』']];
      for (var pi = 0; pi < pairs.length; pi++) {
        var pr = pairs[pi], stack = [], wrong = -1;
        for (i = 0; i < raw.length; i++) {
          var ch = raw.charAt(i);
          if (ch === pr[0]) stack.push(i);
          else if (ch === pr[1]) {
            if (stack.length) stack.pop();
            else {
              var prevC = raw.charAt(i - 1);
              if (pr[1] === ')' && /\d/.test(prevC) && (i - 1 === 0 || /[\s(]/.test(raw.charAt(i - 2)))) continue; // 1) 번호 나열
              if (wrong < 0 && !tocLine(i)) wrong = i;
            }
          }
        }
        var leftover = stack.filter(function (ix) { return !tocLine(ix); });
        if ((leftover.length || wrong >= 0) && bcount < 6) {
          bcount++;
          var at = leftover.length ? leftover[0] : wrong;
          add('typo', 'bracket', at, at + 1, pr[0] + ' … ' + pr[1], '여는 괄호 ‘' + pr[0] + '’와 닫는 괄호 ‘' + pr[1] + '’의 짝이 맞지 않아요.');
        }
      }
      // 따옴표 짝(문서 전체)
      var cstack = [], cwrong = -1;
      for (i = 0; i < raw.length; i++) {
        var cq = raw.charAt(i);
        if (cq === '“') cstack.push(i);
        else if (cq === '”') { if (cstack.length) cstack.pop(); else if (cwrong < 0) cwrong = i; }
      }
      if ((cstack.length || cwrong >= 0) && bcount < 6) {
        bcount++;
        var cat0 = cstack.length ? cstack[0] : cwrong;
        add('typo', 'bracket', cat0, cat0 + 1, '“ … ”', '여는 따옴표 ‘“’와 닫는 따옴표 ‘”’의 짝이 맞지 않아요.');
      }
      var dq = 0, lastQ = -1;
      for (i = 0; i < raw.length; i++) if (raw.charAt(i) === '"') { dq++; lastQ = i; }
      if (dq % 2 === 1 && bcount < 6) {
        bcount++;
        add('typo', 'quote', lastQ, lastQ + 1, '“ … ”', '따옴표 짝이 맞지 않아요. 여는 따옴표와 닫는 따옴표를 확인해 주세요.');
      }
      scan([{ id: 'punct-space', re: /([가-힣)\]”’"])([ \t]+)([,.!?])/g, sub: function (m, a, sp, p) { return a + p; }, why: '문장부호 앞에는 띄어 쓰지 않아요.' }], 'typo');
      scan([{ id: 'punct-dup', re: /(\.\.(?!\.)|,,|;;|::|!!|\?\?)/g, sub: function (m) { return m.charAt(0); }, why: '문장부호를 두 번 쓰지 않게 확인해 주세요.' }], 'typo');
      // 이중 공백 (표·들여쓰기 줄은 건너뜀)
      var msN = 0; off = 0;
      for (li = 0; li < lines.length; li++) {
        var ln = lines[li], lls = off; off += ln.length + 1;
        if (!ln.trim() || /^[\s\t]/.test(ln) || /\t/.test(ln)) continue;
        var runs = ln.match(/\S[ ]{2,}\S/g) || [];
        if (runs.length !== 1) continue;
        var mm = /[ ]{2,}/.exec(ln); if (!mm) continue;
        if (msN >= 6) break;
        msN++;
        add('typo', 'multi-space', lls + mm.index, lls + mm.index + mm[0].length, ' ', '문장 안에 공백이 두 칸 이상 들어가 있어요.');
      }
      // 날짜
      var covered = [];
      function cov(i) { for (var k = 0; k < covered.length; k++) if (i >= covered[k][0] && i < covered[k][1]) return true; return false; }
      var m, reKr = /(\d{1,2})\s?월\s?(\d{1,2})\s?일/g;
      while ((m = reKr.exec(raw))) {
        covered.push([m.index, m.index + m[0].length]);
        var mo = +m[1], d = +m[2];
        if (mo < 1 || mo > 12 || d < 1 || d > pfDays(2024, mo)) {
          add('typo', 'date-kr', m.index, m.index + m[0].length, '날짜 확인 필요', (mo < 1 || mo > 12 ? mo + '월은 없는 달이에요.' : mo + '월에는 ' + d + '일이 없어요.') + ' 날짜를 다시 확인해 주세요.');
        }
      }
      var reDot = /((?:19|20)\d{2})\s?[.\-]\s?(\d{1,2})\s?[.\-]\s?(\d{1,2})/g;
      while ((m = reDot.exec(raw))) {
        if (cov(m.index)) continue;
        var y = +m[1];
        if (y < 1990 || y > 2100) continue;
        covered.push([m.index, m.index + m[0].length]);
        var mo2 = +m[2], d2 = +m[3];
        if (mo2 < 1 || mo2 > 12 || d2 < 1 || d2 > pfDays(y, mo2)) {
          add('typo', 'date-dot', m.index, m.index + m[0].length, '날짜 확인 필요', (mo2 < 1 || mo2 > 12 ? mo2 + '월은 없는 달이에요.' : mo2 + '월에는 ' + d2 + '일이 없어요.') + ' 날짜를 다시 확인해 주세요.');
        }
      }
      var reMon = /(?<![\d.\-])(\d{1,2})\s?월(?!\s?\d{1,2}\s?일)/g;
      while ((m = reMon.exec(raw))) {
        if (cov(m.index)) continue;
        var mo3 = +m[1];
        if (mo3 < 1 || mo3 > 12) add('typo', 'date-month', m.index, m.index + m[0].length, '날짜 확인 필요', mo3 + '월은 없는 달이에요. 월을 다시 확인해 주세요.');
      }
      // 천 단위 쉼표
      var reComma = /(\d[\d,]*\d)(?=\s?(?:원|만\s?원|명|건|호|세대|㎡|%|개|층|회|일|년|개월))/g;
      while ((m = reComma.exec(raw))) {
        var tok = m[1]; if (tok.indexOf(',') === -1) continue;
        var digits = tok.replace(/,/g, ''); if (digits.length < 4) continue;
        if (/^\d{1,3}(,\d{3})+$/.test(tok)) continue;
        var formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        add('typo', 'num-comma', m.index, m.index + tok.length, formatted, '천 단위 쉼표 위치가 어긋나요. ‘' + formatted + '’처럼 세 자리씩 끊어 쓰세요.');
      }
      // 만원/만 원 표기 혼용
      var atM = raw.match(/\d[\d,]*\s?만원/g) || [], spM = raw.match(/\d[\d,]*\s?만\s원/g) || [];
      if (atM.length >= 2 && spM.length >= 2) {
        var mi = raw.search(/\d[\d,]*\s?만원/);
        var mstr = (raw.match(/\d[\d,]*\s?만원/) || [''])[0];
        add('typo', 'manwon-mix', mi, mi + mstr.length, mstr.replace(/\s?만원$/, '만 원'), '금액 표기가 ‘00만원’과 ‘00만 원’으로 섞여 있어요. 한 가지 표기로 통일하세요.');
      }
    })();
    var issues = buckets.spelling.concat(buckets.josa, buckets.typo, buckets.style, buckets.spacing);
    var counts = { spelling: buckets.spelling.length, josa: buckets.josa.length, spacing: buckets.spacing.length, style: buckets.style.length, typo: buckets.typo.length };
    return { total: issues.length, issues: issues, counts: counts, more: more };
  }
  function analyzeText(text) {
    var raw = String(text || '').trim();
    var sentences = splitSentences(raw), lower = raw.toLowerCase();
    var findings = [], seenCheck = {}, seenRule = {};
    RULES.forEach(function (rule) {
      if (seenRule[rule.id]) return;
      if (!matchRule(rule, raw, lower)) return;
      seenRule[rule.id] = 1;
      var c = CHECK_BY_ID[rule.check]; if (!c) return;
      if (seenCheck[c.id]) {
        var ex = findings.filter(function (f) { return f.checkId === c.id; })[0];
        if (ex && ex.excerpts.indexOf(excerptFor(rule, sentences, raw)) === -1) ex.excerpts.push(excerptFor(rule, sentences, raw));
        return;
      }
      seenCheck[c.id] = 1;
      findings.push({
        ruleId: rule.id, checkId: c.id, verdict: c.verdict, title: c.title, q: c.q,
        summary: c.summary, analysis: c.analysis, points: c.points || [],
        bylaw: c.bylaw || [], law: c.law || [], precedents: c.precedents || [],
        excerpt: highlightExcerpt(excerptFor(rule, sentences, raw), rule), excerpts: [excerptFor(rule, sentences, raw)],
        note: rule.note || ''
      });
    });
    // 총회 표현 등 보조 쟁점
    var extra = [];
    if (/총회|입주민\s?총회|주민\s?투표|입주자\s?투표/.test(raw)) {
      extra.push({ title: '‘총회·투표’ 표현 확인', text: '아파트는 조합 총회가 아니라 입주자대표회의 의결(과반수) 또는 전체 입주자등의 투표·서면동의로 결정합니다. 어떤 사안이 입대의 의결 대상이고, 어떤 사안이 입주자등 과반수 동의·투표 대상인지 구분하세요.', check: 'chk-council-quorum' });
    }
    if (/금액|원|만원|억/.test(raw)) {
      extra.push({ title: '금액 기준 · 계약 방법 재확인', text: '금액이 500만원을 넘으면 수의계약 대상이 아닙니다(2회 유찰·긴급 등 예외 제외). 장기수선충당금 지출은 장기수선계획 항목·사용계획서·입대의 의결이 함께 있어야 합니다.', check: 'chk-private-contract' });
    }
    if (/공사|용역|업체|사업자/.test(raw)) {
      extra.push({ title: '사업자 선정 절차 점검', text: '입찰공고 10일 전(긴급·재공고 5일), k-apt·게시판 공고, 적격심사 평가위원 5인 이상 참여·평가표 보관, 낙찰 후 1개월 내 계약서 공개까지 확인하세요.', check: 'chk-bid-open' });
    }
    findings.sort(function (a, b) { return (VORD[a.verdict] == null ? 9 : VORD[a.verdict]) - (VORD[b.verdict] == null ? 9 : VORD[b.verdict]); });
    var counts = { '위배 위험': 0, '절차 보완': 0, '법 우선': 0, '조건부': 0, '적합 주의': 0 };
    findings.forEach(function (f) { if (counts[f.verdict] != null) counts[f.verdict]++; });
    // 잠재 쟁점: 매칭된 체크를 제외한 기본점검 + 컨텍스트 추가
    var potential = [];
    extra.forEach(function (x) { if (!seenCheck[x.check] || !findings.some(function (f) { return f.checkId === x.check; })) potential.push(x); });
    POTENTIAL_DEFAULT.forEach(function (p) { if (!findings.some(function (f) { return f.checkId === p.check; })) potential.push(p); });
    if (!findings.length) {
      potential.unshift({ title: '명시적 위법 문구는 발견되지 않음', text: '입력한 자료에서 법령·관리규약에 명백히 어긋나는 문구는 찾지 못했습니다. 다만 아래 쟁점은 자료에 드러나지 않은 내용도 포함하므로 실제 안건·공고문·회의록과 대조해 확인하세요.', check: '' });
    }
    return { findings: findings, potential: potential, counts: counts, len: raw.length, at: Date.now(), proof: proofreadText(raw) };
  }

  /* ── 파일 읽기 (PDF·HWPX·HWP·텍스트) ──────────────── */
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = D.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { rej(new Error('script')); };
      D.head.appendChild(s);
    });
  }
  function readTextFile(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result || '')); }; r.onerror = rej; r.readAsText(file, 'utf-8'); });
  }
  function readArrayBuffer(file) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(file); });
  }
  async function extractPdf(file) {
    var buf = await readArrayBuffer(file);
    var pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs');
    try { pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs'; } catch (e) {}
    var doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    var out = [], pageTexts = [], pageStarts = [], pageProxies = [], pageItems = [], off = 0;
    for (var i = 1; i <= doc.numPages; i++) {
      var page = await doc.getPage(i);
      var tc = await page.getTextContent();
      var t = '';
      (tc.items || []).forEach(function (x) { t += (x.str || '') + (x.hasEOL ? '\n' : ''); });
      t = t.replace(/\n+$/, '');
      pageTexts.push(t); pageStarts.push(off); pageProxies.push(page);
      pageItems.push((tc.items || []).filter(function (x) { return x && x.str; }).map(function (x) { return { str: x.str, transform: x.transform, width: x.width, height: x.height }; }));
      out.push(t); off += t.length + 1;
    }
    return { text: out.join('\n'), pages: doc.numPages, doc: doc, pdfjs: pdfjs, pageTexts: pageTexts, pageStarts: pageStarts, pageProxies: pageProxies, pageItems: pageItems };
  }
  async function extractHwpx(file) {
    if (!W.JSZip) await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
    if (!W.JSZip) throw new Error('jszip');
    var buf = await readArrayBuffer(file);
    var zip = await W.JSZip.loadAsync(buf);
    var names = Object.keys(zip.files).filter(function (n) { return /Contents\/section\d+\.xml$/i.test(n); }).sort();
    var out = [];
    for (var i = 0; i < names.length; i++) {
      var xml = await zip.file(names[i]).async('string');
      var doc = new DOMParser().parseFromString(xml, 'application/xml');
      var ps = doc.getElementsByTagName('hp:p');
      var lines = [];
      for (var j = 0; j < ps.length; j++) {
        var ts = ps[j].getElementsByTagName('hp:t'); var s = '';
        for (var k = 0; k < ts.length; k++) s += ts[k].textContent || '';
        if (s.trim()) lines.push(s.trim());
      }
      out.push(lines.join('\n'));
    }
    return out.join('\n');
  }
  var HWP_CONVERT_URL = 'https://cdn.jsdelivr.net/npm/hwp-convert@1.13.0/dist/browser/hwp-convert.browser.mjs';
  async function extractHwp(file) {
    var buf = await readArrayBuffer(file);
    var bytes = new Uint8Array(buf);
    var mod;
    try { mod = await import(HWP_CONVERT_URL); }
    catch (e) { var ce = new Error('cdn'); ce.code = 'cdn'; throw ce; }
    try {
      var text = await mod.hwpToText(bytes);
      return String(text == null ? '' : text);
    } catch (e) {
      var nm = String((e && (e.name || (e.constructor && e.constructor.name))) || '');
      var msg = String((e && e.message) || '');
      var pe = new Error(msg || nm || 'hwp');
      pe.code = (/Encrypt/i.test(nm) || /비밀번호|암호|encrypt/i.test(msg)) ? 'encrypted' : 'unsupported';
      throw pe;
    }
  }
  async function handleFile(file) {
    if (!file) return;
    var name = file.name || '첨부파일';
    var ext = (name.split('.').pop() || '').toLowerCase();
    S.review.fileName = name;
    S.review.result = null;
    S.review.pfFilter = 'all';
    S.review.pdf = null; S.review.preview = null; S.review.pageIdx = 0;
    var loaded = false;
    if (ext === 'txt' || ext === 'md' || ext === 'csv') {
      var t = (await readTextFile(file)).replace(/\r\n?/g, '\n'); S.review.text = t; S.review.note = name + ' 불러옴 (' + t.length.toLocaleString() + '자)'; loaded = true;
    } else if (ext === 'pdf') {
      toast('PDF에서 글자를 읽는 중…');
      var r = await extractPdf(file);
      if (String(r.text || '').replace(/\s+/g, '').length < 40) {
        S.review.note = '스캔 이미지 PDF로 보여 글자를 읽지 못했어요. 텍스트를 복사해 붙여넣거나 몽이에게 채팅으로 보내 주세요.';
      } else {
        S.review.text = r.text;
        S.review.pdf = { doc: r.doc, pdfjs: r.pdfjs, numPages: r.pages, pageTexts: r.pageTexts, pageStarts: r.pageStarts, pageProxies: r.pageProxies, pageItems: r.pageItems, hl: {} };
        S.review.note = name + ' · ' + r.pages + '쪽에서 글자 추출 (' + r.text.length.toLocaleString() + '자)'; loaded = true;
      }
    } else if (ext === 'hwpx') {
      toast('HWPX 문서를 읽는 중…');
      var t2 = (await extractHwpx(file)).replace(/\r\n?/g, '\n'); S.review.text = t2; S.review.note = name + '에서 글자 추출 (' + t2.length.toLocaleString() + '자)'; loaded = true;
    } else if (ext === 'hwp') {
      toast('한글 파일(.hwp) 본문을 읽는 중이에요…');
      S.review.text = ''; S.review.note = '한글 파일(.hwp) 본문을 읽는 중이에요…';
      renderReview();
      try {
        var t3 = await extractHwp(file);
        t3 = String(t3 == null ? '' : t3).replace(/\r\n?/g, '\n');
        if (String(t3 || '').replace(/\s+/g, '').length < 40) {
          S.review.note = '본문 글씨를 찾지 못했어요. 스캔 이미지가 담긴 파일이라면 채팅으로 보내 주세요.';
        } else {
          S.review.text = t3; loaded = true;
          S.review.note = name + ' · 한글 파일에서 글자 추출 (' + t3.length.toLocaleString() + '자)';
        }
      } catch (err) {
        var code = err && err.code;
        S.review.note = code === 'encrypted' ? '비밀번호가 걸린 한글 파일은 브라우저에서 열 수 없어요.'
          : code === 'cdn' ? '한글 파일 변환 도구를 불러오지 못했어요. 잠시 후 다시 시도하거나 .hwpx/PDF로 올려 주세요.'
          : '이 형식의 한글 파일은 브라우저에서 읽을 수 없어요. .hwpx나 PDF로 저장하거나 채팅으로 보내 주세요.';
      }
    } else {
      S.review.note = '지원하지 않는 형식이에요. .hwp·.hwpx·.pdf·.txt·.md·.csv 파일이나 텍스트 붙여넣기를 이용해 주세요.';
    }
    renderReview();
    if (loaded && String(S.review.text || '').trim().length >= 12) {
      S.review.result = analyzeText(S.review.text);
      buildReviewPreview();
      S.review.pageIdx = firstIssuePageIdx();
      renderReview();
      setTimeout(function () { var sc = D.querySelector('.rv-sumcard'); if (sc) sc.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30);
    }
  }

  /* ── 문장·맞춤법·오타 점검 UI ───────────────────── */
  function pfMatchFilter(cat, f) {
    if (f === 'all') return true;
    if (f === 'josa-spacing') return cat === 'josa' || cat === 'spacing';
    return cat === f;
  }
  function proofHtml(r) {
    var p = r.proof; if (!p) return '';
    var f = S.review.pfFilter || 'all';
    var h = '<div class="sec-title" id="pfSection"><span>문장·맞춤법·오타 점검</span><span class="sec-sub">' + p.total + '건</span></div>';
    if (!p.total) {
      h += '<div class="card pf-ok"><span class="pf-ok-ic">✓</span><div><b>뚜렷한 맞춤법·오타·어색한 문장이 보이지 않아요</b><p>규칙 기반으로 봤을 때 고칠 부분을 찾지 못했어요.</p></div></div>';
      h += '<p class="pf-disc">브라우저 내 규칙 기반 점검입니다. 미묘한 문맥이나 스캔본은 채팅으로 보내 주시면 한 번 더 꼼꼼히 봐 드릴게요.</p>';
      return h;
    }
    var list = [];
    p.issues.forEach(function (x, pi) { if (pfMatchFilter(x.cat, f)) list.push({ x: x, pi: pi }); });
    h += '<div class="card pf-card"><div class="pf-chips" role="group" aria-label="맞춤법 점검 분류">';
    PF_FILTERS.forEach(function (ft) {
      h += '<button type="button" class="pf-chip" data-pf-filter="' + ft.key + '" aria-pressed="' + (ft.key === f ? 'true' : 'false') + '">' + esc(ft.label) + '</button>';
    });
    h += '</div>';
    if (p.more) h += '<div class="pf-cap">규칙에 걸린 항목이 더 있지만 우선순위 높은 ' + p.total + '건만 보여요.</div>';
    if (!list.length) {
      h += '<div class="pf-empty">이 분류에 해당하는 항목이 없어요. 다른 분류를 눌러 보세요.</div>';
    } else {
      h += '<div class="pf-list">';
      list.forEach(function (it) {
        var x = it.x, pi = it.pi;
        h += '<div class="pf-row" id="pfRow-' + pi + '" data-pf-id="' + pi + '"><div class="pf-top"><span class="pf-badge pf-b-' + x.cat + '">' + esc(PF_CATS[x.cat]) + '</span></div>' +
          '<div class="pf-snip">' + esc(x.pre) + '<mark>' + esc(x.hit) + '</mark>' + esc(x.post) + '</div>' +
          '<div class="pf-fix">→ ' + esc(x.fix) + '</div>' +
          '<p class="pf-why">' + esc(x.why) + '</p></div>';
      });
      h += '</div>';
    }
    h += '</div>';
    h += '<p class="pf-disc">브라우저 내 규칙 기반 점검입니다. 미묘한 문맥이나 스캔본은 채팅으로 보내 주시면 한 번 더 꼼꼼히 봐 드릴게요.</p>';
    return h;
  }

  /* ── 회의 검토 원문 미리보기 · 세로 연속 스크롤 · 노란 하이라이트 바로 이동 · 줌 뷰어 ───── */
  var PV_PDF_SCALE = 2.0;
  var PV_ZOOMS = [1, 1.5, 2, 2.5];
  var PV_BATCH = 20;               // 이 쪽수 이하 문서는 처음부터 모두 그린다
  var PV_LAZY_MARGIN = '700px 0px'; // 이만큼 가까워지면 그 쪽을 그리고, 멀어지면 비운다
  var PV_CTL = { inline: null, modal: null };

  function pvNoSpace(str) { return String(str || '').replace(/\s+/g, ''); }

  function pvTextIndex(text) {
    var ns = '', map = [];
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (/\s/.test(ch)) continue;
      ns += ch; map.push(i);
    }
    return { ns: ns, map: map };
  }

  // 하이라이트마다 바로 갈 대상 하나만 남기도록 겹치는 구간을 잘라 낸다(법령 finding 우선 → 맞춤법 proof).
  function pvResolveRanges(list) {
    var prio = list.slice().sort(function (x, y) {
      var kx = x.kind === 'finding' ? 0 : 1, ky = y.kind === 'finding' ? 0 : 1;
      if (kx !== ky) return kx - ky;
      var dx = (+x.id) - (+y.id); if (dx) return dx;
      return x.a - y.a || x.b - y.b;
    });
    var taken = [];
    function subtract(a, b) {
      var parts = [[a, b]];
      for (var i = 0; i < taken.length && parts.length; i++) {
        var tk = taken[i], next = [];
        for (var j = 0; j < parts.length; j++) {
          var p = parts[j];
          if (tk[1] <= p[0] || tk[0] >= p[1]) { next.push(p); continue; }
          if (tk[0] > p[0]) next.push([p[0], tk[0]]);
          if (tk[1] < p[1]) next.push([tk[1], p[1]]);
        }
        parts = next;
      }
      return parts;
    }
    function take(a, b) {
      taken.push([a, b]);
      taken.sort(function (x, y) { return x[0] - y[0]; });
      var mg = [];
      taken.forEach(function (t) {
        var last = mg[mg.length - 1];
        if (last && t[0] <= last[1]) { if (t[1] > last[1]) last[1] = t[1]; }
        else mg.push([t[0], t[1]]);
      });
      taken = mg;
    }
    var out = [];
    prio.forEach(function (r) {
      if (!(r.b > r.a)) return;
      subtract(r.a, r.b).forEach(function (p) {
        if (p[1] - p[0] >= 1) { out.push({ a: p[0], b: p[1], kind: r.kind, id: r.id }); take(p[0], p[1]); }
      });
    });
    out.sort(function (x, y) { return x.a - y.a || x.b - y.b; });
    var merged = [];
    out.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && last.kind === r.kind && last.id === r.id && r.a <= last.b + 1) { if (r.b > last.b) last.b = r.b; }
      else merged.push({ a: r.a, b: r.b, kind: r.kind, id: r.id });
    });
    return merged;
  }

  // 법령 findings(h.excerpts) + 맞춤법 proof(문장 범위) → 원문 오프셋 하이라이트 범위 {a,b,kind,id}
  // lead = 분석에 쓰인 trim 된 본문과 원문 사이의 앞쪽 공백 길이(proof 오프셋 보정)
  function pvCollectTextRanges(text, result, lead) {
    var idx = pvTextIndex(text), raw = [];
    function addRange(a, b, kind, id) {
      a = Math.max(0, a); b = Math.min(text.length, b);
      if (b - a >= 1) raw.push({ a: a, b: b, kind: kind, id: String(id) });
    }
    function findNeedle(needle, kind, id) {
      var n = pvNoSpace(needle); if (n.length < 3) return;
      var from = 0, hits = 0;
      while (hits < 6) {
        var j = idx.ns.indexOf(n, from); if (j === -1) break;
        addRange(idx.map[j], idx.map[j + n.length - 1] + 1, kind, id);
        from = j + n.length; hits++;
      }
    }
    if (result) {
      (result.findings || []).forEach(function (f, fi) {
        arr(f.excerpts).forEach(function (ex) { findNeedle(ex, 'finding', fi); });
        if (!arr(f.excerpts).length && f.excerpt) findNeedle(String(f.excerpt).replace(/[⟦⟧]/g, ''), 'finding', fi);
      });
      var p = result.proof, ld = lead || 0;
      if (p && p.issues) p.issues.forEach(function (x, pi) {
        if (x.sst != null && x.sen != null && x.sen > x.sst) {
          if (x.sen - x.sst > 140) addRange(Math.max(x.sst, x.st - 50) + ld, Math.min(x.sen, x.en + 50) + ld, 'proof', pi);
          else addRange(x.sst + ld, x.sen + ld, 'proof', pi);
        } else if (x.st != null) addRange(x.st + ld, x.en + ld, 'proof', pi);
      });
    }
    return pvResolveRanges(raw);
  }

  function pvSegmentsForLine(lineStart, lineLen, ranges) {
    var segs = [], lineEnd = lineStart + lineLen;
    for (var i = 0; i < ranges.length; i++) {
      var r = ranges[i];
      if (r.b <= lineStart) continue;
      if (r.a >= lineEnd) break;
      var a = Math.max(r.a, lineStart), b = Math.min(r.b, lineEnd);
      if (b > a) segs.push({ a: a - lineStart, b: b - lineStart, kind: r.kind, id: r.id });
    }
    return segs;
  }

  function pvLineInner(txt, lineStart, ranges) {
    var segs = pvSegmentsForLine(lineStart, txt.length, ranges), html = '', pos = 0;
    segs.forEach(function (sg) {
      if (sg.a > pos) html += esc(txt.slice(pos, sg.a));
      html += '<mark class="pv-hl" role="button" tabindex="0" data-jump-kind="' + sg.kind + '" data-jump-id="' + sg.id + '">' + esc(txt.slice(sg.a, sg.b)) + '</mark>';
      pos = sg.b;
    });
    if (pos < txt.length) html += esc(txt.slice(pos));
    return html;
  }

  // 한글·텍스트 파일 → A4 흰 종이 문서 시트 페이지 메타(쪽별 줄 목록).
  // 본문 HTML은 그 쪽이 화면에 들어올 때 만들어 긴 문서(198쪽 HWP 등)도 처음에 느려지지 않게 한다.
  function pvBuildSheetMeta(text, ranges) {
    var MAXC = 720, MAXL = 26;
    var pages = [], cur = { start: 0, end: 0, lines: [] }, curC = 0;
    var pos = 0, rawLines = text.split('\n');
    function pushLine(txt, off) { cur.lines.push({ txt: txt, off: off }); cur.end = off + txt.length; curC += txt.length; }
    function flush(at) {
      if (!cur.lines.length) { cur.start = at; return; }
      cur.end = Math.max(cur.end, cur.start);
      pages.push(cur);
      cur = { start: at, end: at, lines: [] }; curC = 0;
    }
    rawLines.forEach(function (ln) {
      var off = pos; pos += ln.length + 1;
      if (ln.length > MAXC) {
        for (var i = 0; i < ln.length; i += MAXC) {
          var seg = ln.slice(i, i + MAXC);
          if (curC > 0 && (curC + seg.length > MAXC || cur.lines.length >= MAXL)) flush(off + i);
          pushLine(seg, off + i);
        }
        return;
      }
      if (curC > 0 && (curC + ln.length > MAXC || (cur.lines.length >= MAXL && ln.length > 0))) flush(off);
      pushLine(ln, off);
    });
    if (cur.lines.length || !pages.length) { cur.end = text.length; pages.push(cur); }
    var totalMarks = 0;
    pages.forEach(function (pg, i) {
      var hs = 0;
      for (var k = 0; k < ranges.length; k++) {
        var r = ranges[k];
        if (r.b <= pg.start) continue;
        if (r.a >= pg.end) break;
        hs++;
      }
      pg.num = i + 1; pg.hits = hs;
      pg.estH = Math.max(420, 64 + pg.lines.length * 24);
      totalMarks += hs;
    });
    return { pages: pages, hits: totalMarks };
  }

  function pvSheetPageHtml(pg, ranges) {
    var body = '';
    pg.lines.forEach(function (ln) {
      if (ln.txt.length) body += '<div class="pv-ln">' + pvLineInner(ln.txt, ln.off, ranges) + '</div>';
      else body += '<div class="pv-ln pv-blank"></div>';
    });
    return body;
  }

  // PDF 한 쪽의 글자 아이템 → 노란 하이라이트가 걸린 글자 구간(대상 kind/id 포함)
  function pvPdfPageRanges(pdf, pageIdx, result, lead) {
    if (!pdf.ranges) pdf.ranges = {};
    if (pdf.ranges[pageIdx]) return pdf.ranges[pageIdx];
    var page = pdf.pageProxies[pageIdx];
    if (!page) { pdf.ranges[pageIdx] = []; return []; }
    var items = pdf.pageItems[pageIdx] || [];
    var ns = '', map = [];
    items.forEach(function (it, ii) {
      var st2 = String(it.str || '');
      for (var ci = 0; ci < st2.length; ci++) {
        if (/\s/.test(st2.charAt(ci))) continue;
        ns += st2.charAt(ci); map.push({ ii: ii, ci: ci });
      }
    });
    var raw = [];
    function addNs(j0, j1, kind, id) { if (j1 > j0) raw.push({ a: j0, b: j1, kind: kind, id: String(id) }); }
    function findInPage(needle, kind, id) {
      var n = pvNoSpace(needle); if (n.length < 2) return;
      var from = 0, hits = 0;
      while (hits < 4) {
        var j = ns.indexOf(n, from); if (j === -1) break;
        addNs(j, j + n.length, kind, id); from = j + n.length; hits++;
      }
    }
    if (result) {
      (result.findings || []).forEach(function (f, fi) {
        arr(f.excerpts).forEach(function (ex) { findInPage(ex, 'finding', fi); });
      });
      var p = result.proof, pStart = pdf.pageStarts[pageIdx] || 0, pText = pdf.pageTexts[pageIdx] || '', ld = lead || 0;
      if (p && p.issues) p.issues.forEach(function (x, pi) {
        if (x.st == null) return;
        var st = x.st + ld, en = x.en + ld;
        if (st < pStart || st >= pStart + pText.length + 1) return;
        var ls = st - pStart, le = Math.max(ls, en - pStart);
        var winS = Math.max(0, ls - 8), winE = Math.min(pText.length, le + 8);
        var winNs = pvNoSpace(pText.slice(winS, winE)), hitNs = pvNoSpace(x.hit);
        var j = ns.indexOf(winNs), k = winNs.indexOf(hitNs);
        if (j !== -1 && k !== -1 && hitNs) addNs(j + k, j + k + hitNs.length, 'proof', pi);
        else findInPage(pText.slice(ls, le), 'proof', pi);
      });
    }
    var res = pvResolveRanges(raw);
    pdf.ranges[pageIdx] = res;
    return res;
  }

  // PDF 페이지 텍스트 아이템을 실제 좌표(viewport) 사각형으로 변환해 노란 덧칠 위치 계산(쪽 단위 지연 계산)
  function pvPdfPageHighlights(pdf, pageIdx, result, lead) {
    if (pdf.hl[pageIdx]) return pdf.hl[pageIdx];
    var page = pdf.pageProxies[pageIdx];
    if (!page) return { rects: [], hits: 0, w: 595, h: 842 };
    var vp = page.getViewport({ scale: PV_PDF_SCALE });
    var items = pdf.pageItems[pageIdx] || [];
    var ranges = pvPdfPageRanges(pdf, pageIdx, result, lead);
    var map = [];
    items.forEach(function (it, ii) {
      var st2 = String(it.str || '');
      for (var ci = 0; ci < st2.length; ci++) {
        if (/\s/.test(st2.charAt(ci))) continue;
        map.push({ ii: ii, ci: ci });
      }
    });
    var rects = [];
    ranges.forEach(function (r) {
      var rawRects = [], j = r.a;
      while (j < r.b) {
        var ii = map[j].ii, ci0 = map[j].ci, ci1 = ci0;
        while (j + 1 < r.b && map[j + 1].ii === ii) { j++; ci1 = map[j].ci; }
        j++;
        var it = items[ii], st3 = String(it.str || '');
        var tx = pdf.pdfjs.Util.transform(vp.transform, it.transform);
        var fontH = Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 10;
        var wTotal = it.width * vp.scale;
        var x0 = tx[4] + wTotal * (ci0 / st3.length);
        var x1 = tx[4] + wTotal * ((ci1 + 1) / st3.length);
        var yBase = tx[5];
        rawRects.push({ x: x0, y: yBase - fontH * 0.94, w: Math.max(2, x1 - x0), h: fontH * 1.22 });
      }
      rawRects.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
      var lineRects = [];
      rawRects.forEach(function (q) {
        var last = null;
        for (var k = lineRects.length - 1; k >= 0; k--) {
          var cand = lineRects[k];
          if (Math.abs((cand.y + cand.h / 2) - (q.y + q.h / 2)) < Math.max(3, Math.min(cand.h, q.h) * 0.45)) { last = cand; break; }
        }
        if (last && q.x <= last.x + last.w + Math.max(4, q.h * 0.3) && q.x + q.w >= last.x - 2) {
          var right = Math.max(last.x + last.w, q.x + q.w);
          var top = Math.min(last.y, q.y), bot = Math.max(last.y + last.h, q.y + q.h);
          last.x = Math.min(last.x, q.x); last.w = right - last.x; last.y = top; last.h = bot - top;
        } else lineRects.push({ x: q.x, y: q.y, w: q.w, h: q.h });
      });
      lineRects.forEach(function (q) {
        rects.push({
          l: Math.max(0, q.x / vp.width * 100), t: Math.max(0, q.y / vp.height * 100),
          w: Math.min(100, q.w / vp.width * 100), h: Math.min(100, q.h / vp.height * 100),
          kind: r.kind, id: r.id
        });
      });
    });
    var res = { rects: rects, hits: ranges.length, w: Math.round(vp.width * 10) / 10, h: Math.round(vp.height * 10) / 10 };
    pdf.hl[pageIdx] = res;
    return res;
  }

  function pvRectHtml(q) {
    return '<i class="pv-hl-rect" role="button" data-jump-kind="' + q.kind + '" data-jump-id="' + q.id + '" style="left:' + q.l.toFixed(3) + '%;top:' + q.t.toFixed(3) + '%;width:' + q.w.toFixed(3) + '%;height:' + q.h.toFixed(3) + '%"></i>';
  }

  function buildReviewPreview() {
    var st = S.review, r = st.result, text = String(st.text || '').replace(/\r/g, '');
    if (!r || text.trim().length < 12) { st.preview = null; return; }
    var lead = text.length - text.replace(/^\s+/, '').length;
    if (st.pdf && st.pdf.doc) {
      st.pdf.ranges = {}; st.pdf.hl = {};
      var pv = { kind: 'pdf', pdf: st.pdf, pages: [], totalHits: 0, lead: lead };
      for (var i = 0; i < st.pdf.numPages; i++) {
        var pg0 = st.pdf.pageProxies[i];
        var vp = pg0 ? pg0.getViewport({ scale: PV_PDF_SCALE }) : { width: 595, height: 842 };
        var rs = pvPdfPageRanges(st.pdf, i, r, lead);
        pv.pages.push({ num: i + 1, hits: rs.length, w: Math.round(vp.width * 10) / 10, h: Math.round(vp.height * 10) / 10 });
        pv.totalHits += rs.length;
      }
      st.preview = pv;
    } else {
      var ranges = pvCollectTextRanges(text, r, lead);
      var sh = pvBuildSheetMeta(text, ranges);
      st.preview = { kind: 'sheet', pages: sh.pages, totalHits: sh.hits, lead: lead, ranges: ranges };
    }
    st.pageIdx = 0;
  }

  function firstIssuePageIdx() {
    var pv = S.review.preview; if (!pv) return 0;
    for (var i = 0; i < pv.pages.length; i++) if (pv.pages[i].hits > 0) return i;
    return 0;
  }

  /* ── 세로 연속 스크롤 흐름: 쪽 껍데기는 모두 두고, 보이는 쪽만 내용을 그린다 ── */
  function pvShellHtml(pv, i, inModal) {
    var pg = pv.pages[i], prefix = inModal ? 'pvM' : 'pv';
    var lab = '<div class="pv-pglabel"><span class="pv-pgnum">' + pg.num + '쪽</span>' + (pg.hits ? '<span class="pv-pghits">· 노란 표시 ' + pg.hits + '건</span>' : '') + '</div>';
    var openAttr = inModal ? '' : ' data-pv-open="' + i + '" role="button" tabindex="0" aria-label="원문 크게 보기"';
    var inner;
    if (pv.kind === 'pdf') {
      inner = '<div class="pv-stage"' + openAttr + '><div class="pv-page" style="aspect-ratio:' + pg.w + ' / ' + pg.h + '"><canvas class="pv-canvas"></canvas><div class="pv-ovl"></div></div></div>';
    } else {
      inner = '<div class="pv-stage"' + openAttr + '><div class="pv-sheet-host"><div class="pv-sheet pv-sheet-ph" style="min-height:' + (pg.estH || 420) + 'px"><span>' + pg.num + '쪽</span></div></div></div>';
    }
    return '<section class="pv-pgwrap" id="' + prefix + 'Pg-' + i + '" data-pg="' + i + '">' + lab + inner + '</section>';
  }

  function pvAllShellsHtml(pv, inModal) {
    var h = '';
    for (var i = 0; i < pv.pages.length; i++) h += pvShellHtml(pv, i, inModal);
    return h;
  }

  function previewHtml() {
    var pv = S.review.preview; if (!pv || !pv.pages.length) return '';
    var idx = Math.max(0, Math.min(pv.pages.length - 1, S.review.pageIdx | 0));
    var n = pv.pages.length;
    var h = '<div class="card rv-preview" id="rvPreview">';
    h += '<div class="pvp-head"><span class="pvp-k">원문 미리보기</span>' +
      (pv.totalHits ? '<span class="pvp-badge"><i class="pvp-dot"></i>노란 표시 ' + pv.totalHits + '건</span>' : '<span class="pvp-badge off">표시할 문제 문장 없음</span>') + '</div>';
    if (pv.kind !== 'pdf') h += '<p class="pvp-note">한글·텍스트는 A4 문서로 표시 · PDF는 원본 페이지 그대로</p>';
    h += '<p class="pvp-tip">위아래로 이어서 넘겨요 · <b>노란 표시</b>를 누르면 해당 진단으로 바로 이동</p>';
    var hitPages = [];
    pv.pages.forEach(function (p, i) { if (p.hits > 0) hitPages.push(i); });
    if (hitPages.length) {
      var show = hitPages.slice(0, 12);
      h += '<div class="pvp-pills" role="group" aria-label="노란 표시가 있는 쪽">' + show.map(function (i) {
        var p = pv.pages[i];
        return '<button type="button" class="pvp-pill' + (i === idx ? ' on' : '') + '" data-pv-page="' + i + '" aria-pressed="' + (i === idx ? 'true' : 'false') + '">' + p.num + '쪽 <b>' + p.hits + '건</b></button>';
      }).join('') + (hitPages.length > show.length ? '<span class="pvp-morepill">+' + (hitPages.length - show.length) + '쪽 더</span>' : '') + '</div>';
    }
    if (n > PV_BATCH) {
      h += '<div class="pvp-longbar"><span class="pvp-longinfo">전체 ' + n + '쪽 · 스크롤하는 쪽만 그려요</span>' +
        (pv.kind === 'sheet' ? '<button type="button" class="pvp-longbtn" data-pv-all>전체 ' + n + '쪽 보기</button>' : '') + '</div>';
    }
    h += '<div class="pv-scroll" id="pvScroll" role="region" aria-label="원문 미리보기 세로 스크롤"><div class="pv-flow" id="pvFlow">' + pvAllShellsHtml(pv, false) + '</div></div>';
    h += '<div class="pvp-foot"><span class="pvp-cur" aria-live="polite">' + (idx + 1) + '쪽 / 전체 ' + n + '쪽</span>' +
      '<button type="button" class="pvp-zoomhint" data-pv-open-cur>눌러서 크게 보기 ⤢</button></div>';
    h += '</div>';
    return h;
  }

  function refreshReviewPreview() {
    var w = D.getElementById('rvPreviewWrap');
    if (!w) { renderReview(); return; }
    w.innerHTML = previewHtml();
    pvAfterRender();
  }

  async function pvHydratePdfCanvas(canvas, pdf, pageIdx) {
    if (!canvas || !pdf || !pdf.doc) return;
    var token = (canvas.__pvToken = (canvas.__pvToken || 0) + 1);
    try {
      var page = pdf.pageProxies[pageIdx]; if (!page) return;
      var vp = page.getViewport({ scale: PV_PDF_SCALE });
      canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
      var ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      if (canvas.__pvToken !== token) return;
    } catch (e) { /* 렌더 실패는 조용히 무시(글자 추출·진단은 유지) */ }
  }

  function pvTeardownFlow(ctl) {
    if (!ctl) return;
    ctl.dead = true;
    if (ctl.io) { try { ctl.io.disconnect(); } catch (e) {} ctl.io = null; }
    if (ctl.raf) { try { cancelAnimationFrame(ctl.raf); } catch (e) {} ctl.raf = 0; }
  }

  function pvCreateFlow(mode) {
    var pv = S.review.preview; if (!pv) return null;
    var scroll = D.getElementById(mode === 'modal' ? 'pvModalScroll' : 'pvScroll');
    var flow = D.getElementById(mode === 'modal' ? 'pvModalFlow' : 'pvFlow');
    if (!scroll || !flow) return null;
    var ctl = {
      mode: mode, pv: pv, scroll: scroll, flow: flow, prefix: mode === 'modal' ? 'pvM' : 'pv',
      zoom: mode === 'modal' ? (PV_ZOOMS[S.review.viewer.zoom] || 1) : 1,
      io: null, raf: 0, dead: false, full: false, paused: false, cur: 0, baseW: 0
    };
    scroll.__pvCtl = ctl;
    if (!scroll.__pvScrollBound) {
      scroll.__pvScrollBound = true;
      scroll.addEventListener('scroll', function () {
        var c = scroll.__pvCtl;
        if (c && c.mode === 'inline' && c.dead && S.review.preview) {
          // 인라인 흐름이 다시 만들어지면 새 컨트롤러를 붙여 둔다
          var live = PV_CTL.inline;
          if (live && live.scroll === scroll && !live.dead) { scroll.__pvCtl = live; c = live; }
        }
        if (c && !c.dead) pvQueueSync(c);
      }, { passive: true });
    }
    return ctl;
  }

  function pvPageTop(ctl, i) {
    var wrap = D.getElementById(ctl.prefix + 'Pg-' + i); if (!wrap) return 0;
    return ctl.flow.offsetTop + wrap.offsetTop;
  }

  function pvRenderPage(ctl, i, force) {
    var pv = ctl.pv, pg = pv.pages[i]; if (!pg) return;
    var wrap = D.getElementById(ctl.prefix + 'Pg-' + i); if (!wrap) return;
    if (pv.kind === 'pdf') {
      var ovl = wrap.querySelector('.pv-ovl');
      if (ovl && ovl.getAttribute('data-filled') !== '1') {
        var hl = pvPdfPageHighlights(pv.pdf, i, S.review.result, pv.lead || 0);
        ovl.innerHTML = hl.rects.map(pvRectHtml).join('');
        ovl.setAttribute('data-filled', '1');
      }
      var canvas = wrap.querySelector('canvas');
      if (canvas && (force || wrap.getAttribute('data-rendered') !== '1')) {
        wrap.setAttribute('data-rendered', '1');
        pvHydratePdfCanvas(canvas, pv.pdf, i);
      }
      return;
    }
    if (wrap.getAttribute('data-rendered') === '1' && !force) return;
    if (!pg.bodyHtml) pg.bodyHtml = pvSheetPageHtml(pg, pv.ranges);
    var host = wrap.querySelector('.pv-sheet-host');
    if (host) host.innerHTML = '<div class="pv-sheet"><div class="pv-sheet-in">' + pg.bodyHtml + '</div></div>';
    wrap.setAttribute('data-rendered', '1');
  }

  function pvUnrenderPage(ctl, i) {
    if (ctl.full) return;
    var pv = ctl.pv, pg = pv.pages[i]; if (!pg) return;
    var wrap = D.getElementById(ctl.prefix + 'Pg-' + i); if (!wrap) return;
    if (wrap.getAttribute('data-rendered') !== '1') return;
    if (pv.kind === 'pdf') {
      var canvas = wrap.querySelector('canvas');
      if (canvas) {
        canvas.__pvToken = (canvas.__pvToken || 0) + 1;
        try { canvas.width = 0; canvas.height = 0; } catch (e) {}
      }
      wrap.setAttribute('data-rendered', '0');
      return;
    }
    var host = wrap.querySelector('.pv-sheet-host'); if (!host) return;
    var h = host.offsetHeight || pg.estH || 420;
    host.innerHTML = '<div class="pv-sheet pv-sheet-ph" style="min-height:' + Math.round(h) + 'px"><span>' + pg.num + '쪽</span></div>';
    wrap.setAttribute('data-rendered', '0');
  }

  function pvObserve(ctl) {
    if (ctl.io) { try { ctl.io.disconnect(); } catch (e) {} ctl.io = null; }
    if (ctl.full) return;
    if (typeof W.IntersectionObserver !== 'function') {
      for (var k = 0; k < Math.min(6, ctl.pv.pages.length); k++) pvRenderPage(ctl, k);
      return;
    }
    var io = new W.IntersectionObserver(function (entries) {
      if (ctl.dead || ctl.paused) return;
      entries.forEach(function (en) {
        var i = +en.target.getAttribute('data-pg');
        if (en.isIntersecting) pvRenderPage(ctl, i);
        else pvUnrenderPage(ctl, i);
      });
    }, { root: ctl.scroll, rootMargin: PV_LAZY_MARGIN, threshold: 0 });
    ctl.io = io;
    var wraps = ctl.flow.children;
    for (var i = 0; i < wraps.length; i++) io.observe(wraps[i]);
  }

  // 긴 문서(20쪽 초과)의 '전체 N쪽 보기' — 쪽을 조금씩 나눠 그려 화면이 멈추지 않게
  function pvRenderAll(ctl) {
    if (!ctl || ctl.full || ctl.filling) return;
    ctl.filling = true;
    var pv = ctl.pv, n = pv.pages.length, i = 0, done = 0;
    if (ctl.io) { try { ctl.io.disconnect(); } catch (e) {} ctl.io = null; }
    var btn = D.querySelector('#rvPreview [data-pv-all]');
    function step() {
      if (ctl.dead) return;
      var end = Math.min(n, i + 6);
      for (; i < end; i++) { pvRenderPage(ctl, i, true); done++; }
      if (btn && i < n) btn.textContent = '전체 ' + n + '쪽 불러오는 중… ' + Math.round(i / n * 100) + '%';
      if (i < n) setTimeout(step, 16);
      else {
        ctl.full = true; ctl.filling = false;
        if (btn) { btn.textContent = '전체 ' + n + '쪽 펼침 ✓'; btn.disabled = true; btn.classList.add('done'); }
      }
    }
    step();
  }

  function pvQueueSync(ctl) {
    if (ctl.raf) return;
    ctl.raf = requestAnimationFrame(function () { ctl.raf = 0; if (!ctl.dead) pvSyncCurrent(ctl); });
  }

  function pvCurrentIndex(ctl) {
    var n = ctl.pv.pages.length, st = ctl.scroll.scrollTop;
    // 화면 위에서 40% 지점을 지나간 마지막 쪽을 '지금 보는 쪽'으로 센다(마지막 쪽은 끝까지 스크롤해도 위로 못 올라오므로)
    var y = st + Math.max(24, ctl.scroll.clientHeight * 0.4);
    var idx = 0;
    for (var i = 0; i < n; i++) {
      if (pvPageTop(ctl, i) <= y + 1) idx = i; else break;
    }
    return idx;
  }

  function pvSyncCurrent(ctl) {
    if (!ctl || ctl.dead) return;
    var pv = ctl.pv, n = pv.pages.length, i = pvCurrentIndex(ctl);
    ctl.cur = i;
    if (ctl.mode === 'inline') {
      S.review.pageIdx = i;
      var cur = D.querySelector('#rvPreview .pvp-cur');
      if (cur) cur.textContent = (i + 1) + '쪽 / 전체 ' + n + '쪽';
      var pills = D.querySelectorAll('#rvPreview .pvp-pill');
      Array.prototype.forEach.call(pills, function (b) {
        var on = (+b.getAttribute('data-pv-page')) === i;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    } else {
      var v = S.review.viewer; if (v) v.idx = i;
      var mc = D.querySelector('#pvModal .pv-mcount'); if (mc) mc.textContent = (i + 1) + ' / ' + n;
      var mb = D.querySelector('#pvModal .pv-mbadge');
      if (mb) {
        var hits = pv.pages[i].hits || 0;
        mb.hidden = !hits;
        mb.innerHTML = '<i class="pvp-dot"></i>노란 표시 ' + hits + '건';
      }
    }
  }

  function pvScrollToPage(ctl, i, smooth) {
    if (!ctl || ctl.dead) return;
    var pv = ctl.pv, n = pv.pages.length;
    i = Math.max(0, Math.min(n - 1, i | 0));
    pvRenderPage(ctl, i, true);
    if (i > 0) pvRenderPage(ctl, i - 1);
    if (i + 1 < n) pvRenderPage(ctl, i + 1);
    var y = Math.max(0, pvPageTop(ctl, i));
    if (smooth && ctl.scroll.scrollTo) {
      try { ctl.scroll.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { ctl.scroll.scrollTop = y; }
    } else ctl.scroll.scrollTop = y;
    ctl.cur = i;
    pvSyncCurrent(ctl);
  }

  function pvMountInline() {
    if (PV_CTL.inline) { pvTeardownFlow(PV_CTL.inline); PV_CTL.inline = null; }
    var pv = S.review.preview; if (!pv || !D.getElementById('rvPreview')) return;
    var ctl = pvCreateFlow('inline'); if (!ctl) return;
    PV_CTL.inline = ctl;
    var target = Math.max(0, Math.min(pv.pages.length - 1, S.review.pageIdx | 0));
    // 처음 보일 때는 지금 문제 쪽 주변을 바로 그리고, 나머지는 스크롤에 맞춰 그린다
    pvRenderPage(ctl, target, true);
    if (target > 0) pvRenderPage(ctl, target - 1, true);
    if (target + 1 < pv.pages.length) pvRenderPage(ctl, target + 1, true);
    if (pv.kind === 'sheet' && pv.pages.length <= PV_BATCH) {
      ctl.full = true;
      for (var i = 0; i < pv.pages.length; i++) pvRenderPage(ctl, i, true);
    } else {
      pvObserve(ctl);
    }
    ctl.scroll.scrollTop = Math.max(0, pvPageTop(ctl, target));
    ctl.cur = target;
    pvSyncCurrent(ctl);
  }

  function pvAfterRender() {
    if (!S.review.preview || !D.getElementById('rvPreview')) {
      if (PV_CTL.inline) { pvTeardownFlow(PV_CTL.inline); PV_CTL.inline = null; }
      return;
    }
    pvMountInline();
  }

  /* ── 노란 하이라이트 → 진단 카드/맞춤법 점검 행으로 바로 이동 ── */
  function pvPulse(el, delay) {
    if (!el) return;
    if (el.__jumpT1) clearTimeout(el.__jumpT1);
    if (el.__jumpT2) clearTimeout(el.__jumpT2);
    el.classList.remove('jump-focus');
    void el.offsetWidth;
    function go() {
      el.classList.add('jump-focus');
      el.__jumpT2 = setTimeout(function () { el.classList.remove('jump-focus'); }, 2100);
    }
    if (delay) el.__jumpT1 = setTimeout(go, delay); else go();
  }

  function pvScrollToEl(el, offset, cb) {
    var y = el.getBoundingClientRect().top + (W.scrollY || W.pageYOffset || 0) - offset;
    try { W.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch (e) { W.scrollTo(0, Math.max(0, y)); }
    if (cb) setTimeout(cb, 420);
  }

  function pvSetFindingOpen(idx, op) {
    var card = D.querySelector('.rv-find[data-find="' + idx + '"]'); if (!card) return;
    card.classList.toggle('open', !!op);
    Array.prototype.forEach.call(D.querySelectorAll('[data-find-toggle="' + idx + '"]'), function (b) {
      b.setAttribute('aria-expanded', op ? 'true' : 'false');
      if (b.classList.contains('rvf-more')) b.innerHTML = (op ? '법리 접기' : '근거·법리 보기') + FOLD_CHEV;
    });
  }

  function pvJumpTo(kind, id) {
    var r = S.review.result; if (!r) return;
    if (kind === 'finding') {
      var idx = +id, card = D.querySelector('.rv-find[data-find="' + idx + '"]');
      if (!card) return;
      pvSetFindingOpen(idx, true);
      pvScrollToEl(card, 72, function () { pvPulse(card, 40); });
      return;
    }
    if (kind === 'proof') {
      var pi = +id, p = r.proof;
      if (!p || !p.issues || !p.issues[pi]) return;
      var x = p.issues[pi];
      if (!pfMatchFilter(x.cat, S.review.pfFilter || 'all')) {
        S.review.pfFilter = 'all';
        renderReview();
      }
      var row = D.getElementById('pfRow-' + pi);
      if (!row) return;
      pvScrollToEl(row, 96, function () {
        var rr = D.getElementById('pfRow-' + pi); if (rr) pvPulse(rr, 40);
      });
    }
  }

  function pvHandleJump(kind, id) {
    var wasViewer = !!S.review.viewer;
    if (wasViewer) pvCloseViewer();
    if (wasViewer) setTimeout(function () { pvJumpTo(kind, id); }, 70);
    else pvJumpTo(kind, id);
  }

  /* ── 줌 뷰어(라이트박스) : 세로 연속 쪽 + 확대/축소 ── */
  function pvOpenViewer(idx) {
    var pv = S.review.preview; if (!pv || !pv.pages.length) return;
    S.review.viewer = { idx: Math.max(0, Math.min(pv.pages.length - 1, idx | 0)), zoom: 0 };
    var m = D.getElementById('pvModal'); if (!m) return;
    pvRenderViewer();
    m.hidden = false;
    D.documentElement.classList.add('pv-viewer-open');
    // 뒤의 인라인 미리보기는 잠시 쉬게 함(같은 PDF 쪽을 두 번 그리지 않도록)
    var ic = PV_CTL.inline;
    if (ic && !ic.dead) {
      ic.paused = true;
      if (ic.io) { try { ic.io.disconnect(); } catch (e) {} ic.io = null; }
    }
    pvMountModal();
  }

  function pvCloseViewer() {
    S.review.viewer = null;
    if (PV_CTL.modal) { pvTeardownFlow(PV_CTL.modal); PV_CTL.modal = null; }
    var m = D.getElementById('pvModal');
    if (m) { m.hidden = true; m.innerHTML = ''; }
    D.documentElement.classList.remove('pv-viewer-open');
    var ic = PV_CTL.inline;
    if (ic && !ic.dead) {
      ic.paused = false;
      pvObserve(ic);
      pvRenderPage(ic, ic.cur || 0);
    }
  }

  function pvRenderViewer() {
    var v = S.review.viewer, pv = S.review.preview; if (!v || !pv) return;
    var m = D.getElementById('pvModal'); if (!m) return;
    var n = pv.pages.length, z = PV_ZOOMS[v.zoom] || 1;
    var pg = pv.pages[Math.max(0, Math.min(n - 1, v.idx | 0))];
    var h = '<div class="pv-modal-bar">' +
      '<span class="pv-mcount">' + (v.idx + 1) + ' / ' + n + '</span>' +
      '<span class="pv-mbadge"' + (pg.hits ? '' : ' hidden') + '><i class="pvp-dot"></i>노란 표시 ' + pg.hits + '건</span>' +
      '<span class="pv-mspacer"></span>' +
      '<button type="button" class="pv-mbtn" data-pv-zoom="-1" aria-label="축소"' + (v.zoom <= 0 ? ' disabled' : '') + '>−</button>' +
      '<span class="pv-zval" aria-live="polite">' + Math.round(z * 100) + '%</span>' +
      '<button type="button" class="pv-mbtn" data-pv-zoom="1" aria-label="확대"' + (v.zoom >= PV_ZOOMS.length - 1 ? ' disabled' : '') + '>+</button>' +
      '<button type="button" class="pv-mbtn pv-x" data-pv-close aria-label="닫기">×</button>' +
      '</div>' +
      '<div class="pv-modal-scroll" id="pvModalScroll">' +
        '<div class="pv-modal-flow" id="pvModalFlow">' + pvAllShellsHtml(pv, true) + '</div>' +
      '</div>';
    m.innerHTML = h;
  }

  function pvApplyModalWidth(ctl) {
    if (!ctl) return;
    var baseW = Math.max(220, ctl.scroll.clientWidth - 24);
    ctl.baseW = baseW;
    ctl.flow.style.width = Math.round(baseW * ctl.zoom) + 'px';
  }

  function pvMountModal() {
    var pv = S.review.preview, v = S.review.viewer; if (!pv || !v) return;
    if (PV_CTL.modal) { pvTeardownFlow(PV_CTL.modal); PV_CTL.modal = null; }
    var ctl = pvCreateFlow('modal'); if (!ctl) return;
    PV_CTL.modal = ctl;
    pvApplyModalWidth(ctl);
    var target = Math.max(0, Math.min(pv.pages.length - 1, v.idx | 0));
    pvRenderPage(ctl, target, true);
    if (target > 0) pvRenderPage(ctl, target - 1, true);
    if (target + 1 < pv.pages.length) pvRenderPage(ctl, target + 1, true);
    if (pv.kind === 'sheet' && pv.pages.length <= PV_BATCH) {
      ctl.full = true;
      for (var i = 0; i < pv.pages.length; i++) pvRenderPage(ctl, i, true);
    } else {
      pvObserve(ctl);
    }
    ctl.scroll.scrollTop = Math.max(0, pvPageTop(ctl, target));
    ctl.cur = target;
    pvSyncCurrent(ctl);
  }

  function pvLayoutViewer() {
    var ctl = PV_CTL.modal; if (!ctl || ctl.dead) return;
    var cur = ctl.cur || 0;
    pvApplyModalWidth(ctl);
    ctl.scroll.scrollTop = Math.max(0, pvPageTop(ctl, cur));
    pvSyncCurrent(ctl);
  }

  function pvSetZoom(dir) {
    var v = S.review.viewer, ctl = PV_CTL.modal; if (!v) return;
    var nz = Math.max(0, Math.min(PV_ZOOMS.length - 1, v.zoom + dir));
    if (nz === v.zoom) return;
    var oldZ = PV_ZOOMS[v.zoom], newZ = PV_ZOOMS[nz];
    var scroll = D.getElementById('pvModalScroll');
    var curIdx = ctl ? (ctl.cur || 0) : (v.idx || 0);
    var centerX = (oldZ > 1 && scroll) ? (scroll.scrollLeft + scroll.clientWidth / 2) : (scroll ? scroll.clientWidth / 2 : 0);
    v.zoom = nz;
    if (ctl) { ctl.zoom = newZ; pvApplyModalWidth(ctl); }
    var zv = D.querySelector('#pvModal .pv-zval'); if (zv) zv.textContent = Math.round(newZ * 100) + '%';
    var minus = D.querySelector('#pvModal [data-pv-zoom="-1"]'), plus = D.querySelector('#pvModal [data-pv-zoom="1"]');
    if (minus) minus.disabled = nz <= 0;
    if (plus) plus.disabled = nz >= PV_ZOOMS.length - 1;
    if (scroll) {
      scroll.scrollLeft = Math.max(0, centerX * (newZ / oldZ) - scroll.clientWidth / 2);
      if (ctl) scroll.scrollTop = Math.max(0, pvPageTop(ctl, curIdx));
    }
    if (ctl) pvSyncCurrent(ctl);
  }

  function pvViewerGo(delta) {
    var ctl = PV_CTL.modal; if (!ctl) return;
    pvScrollToPage(ctl, (ctl.cur || 0) + delta, true);
  }
  /* ── 회의 검토 화면 ───────────────────────────── */
  function renderReview() {
    var body = D.getElementById('reviewBody'); if (!body || !DATA) return;
    var st = S.review, r = st.result;
    var h = '<div class="vhead"><h2>회의 검토</h2><p>아파트 회의자료를 붙여넣거나 파일을 올리면 관리규약·공동주택관리법·시행령·부산시 준칙·선정지침에 비추어 적법성과 잠재 쟁점을 자동 진단합니다.</p></div>';
    h += '<div class="rv-box">' +
      '<div class="rv-tools">' +
        '<label class="rv-file"><input type="file" id="reviewFile" accept=".hwp,.hwpx,.pdf,.txt,.md,.csv" hidden>📎 파일 올리기</label>' +
        '<button type="button" class="rv-btn ghost" data-review-clear>지우기</button>' +
        '<button type="button" class="rv-btn primary" data-review-run>진단하기</button>' +
      '</div>' +
      '<div class="rv-fmt">지원 형식 · .hwp · .hwpx · .pdf · .txt · .md · .csv</div>' +
      (st.note ? '<div class="rv-note">' + esc(st.note) + '</div>' : '') +
      '<button type="button" class="rv-texttoggle" data-review-texttoggle aria-expanded="' + (st.showInput ? 'true' : 'false') + '" aria-controls="rvTextWrap">' + (st.showInput ? '텍스트 입력 접기' : '텍스트 직접 입력') + FOLD_CHEV + '</button>' +
      '<div class="rv-textwrap" id="rvTextWrap"' + (st.showInput ? '' : ' hidden') + '>' +
        '<textarea id="reviewText" class="rv-text" rows="9" placeholder="회의 공고문·안건·회의록·카톡 공지를 여기에 붙여넣으세요." aria-label="검토할 회의자료">' + esc(st.text || '') + '</textarea>' +
        '<div class="rv-meta">' + (st.text ? esc(st.text.length.toLocaleString()) + '자 입력됨' : '입력된 내용 없음') + '</div>' +
      '</div></div>';

    if (r && st.preview) h += '<div id="rvPreviewWrap">' + previewHtml() + '</div>';

    if (r) {
      var c = r.counts;
      var total = r.findings.length;
      var leadVerdict = c['위배 위험'] ? '위배 위험' : (c['법 우선'] ? '법 우선' : (c['절차 보완'] ? '절차 보완' : (c['조건부'] ? '조건부' : (c['적합 주의'] ? '적합 주의' : '특이사항 없음'))));
      var leadCls = VCLS[leadVerdict] || 'ok';
      h += '<div class="card rv-sumcard"><div class="rvs-top"><span class="rvs-k">종합 판정</span><span class="vbadge v-' + leadCls + '">' + esc(leadVerdict) + '</span></div>' +
        '<div class="rvs-nums">' +
          '<span class="rvs-n"><b class="c-gap">' + c['위배 위험'] + '</b>위배 위험</span>' +
          '<span class="rvs-n"><b class="c-warn">' + c['절차 보완'] + '</b>절차 보완</span>' +
          '<span class="rvs-n"><b class="c-law">' + (c['법 우선'] + c['조건부']) + '</b>법 우선·조건부</span>' +
          '<span class="rvs-n"><b class="c-ok">' + (c['적합 주의'] + r.potential.length) + '</b>주의·쟁점</span>' +
        '</div>' +
        '<p class="rvs-lead">' + (total ? '입력하신 자료에서 <b>' + total + '건</b>의 유의 항목이 감지되었습니다. 판정 배지와 근거 문장을 보고 실제 안건과 대조하세요.' : '명시적인 위법 문구는 감지되지 않았습니다. 아래 잠재 쟁점을 꼭 확인하세요.') + '</p>' +
        '<div class="rvs-acts"><button type="button" class="rv-btn primary sm" data-copy-review>요약 복사 (카톡·기록용)</button></div></div>';

      if (r.findings.length) {
        h += '<div class="sec-title"><span>조항별 상세 진단</span><span class="sec-sub">' + r.findings.length + '건</span></div><div class="rv-findings">';
        r.findings.forEach(function (f, idx) {
          var v = VCLS[f.verdict] || 'warn', an = f.analysis || {};
          var refBtns = '';
          arr(f.bylaw).forEach(function (b) { var it = BY['b' + b]; if (it) refBtns += '<button type="button" class="refchip" data-doc="' + esc(it.key) + '">관리규약 ' + esc(prettyNo(b)) + '</button>'; });
          arr(f.law).forEach(function (k) { var it = BY[k]; if (it) refBtns += '<button type="button" class="refchip" data-doc="' + esc(it.key) + '">' + esc(DOCS[it.p].short + ' ' + docNoText(it)) + '</button>'; });
          var precs = arr(f.precedents).map(function (pid) { return PREC_BY_ID[pid]; }).filter(Boolean);
          h += '<article class="card rv-find" id="rvFind-' + idx + '" data-find="' + idx + '">' +
            '<div class="rvf-top"><span class="vbadge v-' + v + '">' + esc(f.verdict) + '</span><span class="rvf-n">' + (idx + 1) + '</span><button type="button" class="rvf-more" data-find-toggle="' + idx + '" aria-expanded="false">근거·법리 보기' + FOLD_CHEV + '</button></div>' +
            '<h3 class="rvf-title">' + esc(f.title) + '</h3>' +
            '<div class="rvf-excerpt"><span class="rvf-ex-k">자료 문장</span><p>' + esc(f.excerpt).replace(/⟦/g, '<mark>').replace(/⟧/g, '</mark>') + '</p></div>' +
            '<p class="rvf-sum" data-find-toggle="' + idx + '" role="button" tabindex="0" aria-expanded="false"><span class="rvf-sum-tx">' + esc(f.summary || '') + '</span>' + (String(f.summary || '').length > 120 ? '<span class="rvf-sum-hint" aria-hidden="true">전체 보기 ' + FOLD_CHEV + '</span>' : '') + '</p>' +
            '<div class="rvf-chips"><div class="refchips">' + refBtns + '</div></div>' +
            '<div class="rvf-fold"><div class="rvf-fold-in">' +
              '<div class="blk points"><h4>왜 문제가 되나</h4><ul>' + arr(an.binding).concat(arr(an.penalty)).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="blk probs"><h4>결의 효력·리스크</h4><ul>' + arr(an.effect).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="blk acts"><h4>실무 확인 포인트</h4><ul>' + arr(an.action).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
              (precs.length ? '<div class="blk refs precs"><h4>관련 판례</h4>' + precs.map(function (p) { return '<button type="button" class="prow" data-case="' + esc(p.id) + '"><span class="prow-top"><b>' + esc(p.caseNo) + '</b><span>' + esc(p.court + (p.date ? ' · ' + p.date : '')) + '</span></span><span class="prow-t">' + esc(p.title) + '</span><span class="prow-h">' + esc(p.point || p.holding || '') + '</span></button>'; }).join('') + '</div>' : '') +
              '<button type="button" class="rvf-openchk" data-check="' + esc(f.checkId) + '">대조 체크 카드 전체 보기 ›</button>' +
            '</div></div></article>';
        });
        h += '</div>';
      }
      h += '<div class="sec-title"><span>문제가 없더라도 꼭 확인할 잠재 쟁점</span><span class="sec-sub">' + r.potential.length + '개</span></div><div class="rv-potlist">';
      r.potential.forEach(function (p, i) {
        h += '<div class="card rv-pot"><div class="rvp-top"><span class="vbadge v-law">쟁점 점검</span><b>' + esc(p.title) + '</b></div><p>' + esc(p.text) + '</p>' + (p.check && CHECK_BY_ID[p.check] ? '<button type="button" class="rvf-openchk" data-check="' + esc(p.check) + '">관련 대조 체크 보기 ›</button>' : '') + '</div>';
      });
      h += '</div>';
      h += proofHtml(r);
    } else {
      h += '<div class="card rv-guide"><h3>이렇게 진단합니다</h3><ul>' +
        '<li>관리규약·공동주택관리법·시행령·부산시 준칙·선정지침의 53개 대조 항목과 60여 개 규칙(금액 500만원, 5일·7일·10일·60일 공고, 과반수·3분의 2·1/10 정족수, 재계약·외부회계감사·용도 외 사용 등)으로 검사합니다.</li>' +
        '<li>위법이 보이지 않아도 <b>의결정족수·사전공고·이해충돌·계약방법·증빙·공개·재심의</b> 같은 잠재 쟁점을 항상 함께 보여 줍니다.</li>' +
        '<li>각 항목에는 4단 법리(구속력 / 형사·행정제재 / 결의 효력 / 실무 포인트), 근거 조문 칩, 관련 판례가 붙습니다. 조문 칩을 누르면 원문으로 바로 이동합니다.</li></ul></div>';
    }
    h += '<p class="rv-honest">※ 스캔 이미지 PDF·HWP나 사실관계가 복잡한 분쟁은 글자 인식이 안 되거나 규칙 엔진이 놓칠 수 있어요. 그런 자료는 채팅(몽이)으로 보내 주시면 더 깊게 검토해 드립니다. 이 결과는 참고용이며 최종 판단은 변호사·회계사·관할 구청에 확인하세요.</p>';
    body.innerHTML = h;
    pvAfterRender();
  }

  /* ── 라우팅/히스토리 ──────────────────────────── */
  var VIEWS = ['home', 'bylaw', 'laws', 'checks', 'review', 'detail'];
  function docTab(key) { var it = BY[key]; if (!it) return 'home'; if (it.p === 'b' || it.p === 'ba') return 'bylaw'; if (it.p === 'l' || it.p === 'd' || it.p === 'j' || it.p === 'g') return 'laws'; return 'home'; }
  function showView(name) { VIEWS.forEach(function (n) { var v = D.getElementById('view-' + n); if (v) v.hidden = (n !== name); }); syncTopDoc(); }
  function updateDock(tab) { Array.prototype.forEach.call(D.querySelectorAll('.dbtn'), function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === tab ? 'true' : 'false'); }); }
  function renderTab(tab) {
    if (tab === 'home') renderHomeBody();
    else if (tab === 'bylaw') renderBylaw();
    else if (tab === 'laws') renderLaws();
    else if (tab === 'checks') renderChecks();
    else if (tab === 'review') renderReview();
  }
  function normalizeDoc(raw) {
    if (!raw) return '';
    var s = String(raw).trim();
    var m = s.match(/^(ba\d+|b|l|d|j|g)[\s._-]*(.+)$/i);
    if (m) { var k = m[1].toLowerCase() + tok(m[2]); if (BY[k]) return k; }
    var m2 = s.match(/^(bylaw)\s*(\d+)$/i);
    if (m2) return 'b' + m2[2];
    return '';
  }
  function snapshot(extra) {
    var st = {
      smipLaw: 1, tab: S.tab, q: S.q || '', topicTag: S.homeTag || null, homeSub: S.homeSub || null, searchType: S.searchType || 'all',
      faqCat: S.faqCat || '전체', faqQ: S.faqQ || '', bylawChap: S.bylaw.chapter, bylawTag: S.bylaw.tag, lawCat: S.laws.cat, lawTag: S.laws.tag, lawChap: S.laws.chapter || '전체',
      checkMode: S.checks.seg, checkCat: S.checks.cat, checkVerdict: S.checks.verdict,
      doc: S.detail || null, detailQuery: S.detailQuery || '', scrollY: W.scrollY || 0
    };
    if (extra) for (var k in extra) st[k] = extra[k];
    return st;
  }
  function stateUrl(doc) { return doc ? ('?doc=' + encodeURIComponent(doc)) : location.pathname; }
  function stateKey(st) { if (!st || !st.smipLaw) return ''; var c = {}, k; for (k in st) if (k !== 'scrollY' && Object.prototype.hasOwnProperty.call(st, k)) c[k] = st[k]; return JSON.stringify(c); }
  function captureScroll() { try { var cur = history.state; if (cur && cur.smipLaw) { cur.scrollY = W.scrollY || 0; history.replaceState(cur, '', location.href); } } catch (e) {} }
  function pushHistory(extra) { var st = snapshot(extra); try { if (stateKey(st) === stateKey(history.state)) return; history.pushState(st, '', stateUrl(st.doc)); } catch (e) {} }
  function replaceHistory(extra) { var st = snapshot(extra); try { history.replaceState(st, '', stateUrl(st.doc)); } catch (e) {} }
  function applyState(st) {
    if (st && st.smipLaw) {
      S.q = st.q || ''; S.homeTag = st.topicTag || null; S.homeSub = st.homeSub || null; S.searchType = st.searchType || 'all';
      S.faqCat = st.faqCat || '전체'; S.faqQ = st.faqQ || '';
      S.bylaw.chapter = st.bylawChap || '전체'; S.bylaw.tag = st.bylawTag || '전체';
      S.laws.cat = st.lawCat || 'all'; S.laws.tag = st.lawTag || '전체'; S.laws.chapter = st.lawChap || '전체';
      S.checks.seg = st.checkMode || 'check'; S.checks.cat = st.checkCat || '전체'; S.checks.verdict = st.checkVerdict || '전체';
      S.detailQuery = st.detailQuery || '';
      S.tab = st.tab || 'home';
      S.detail = (st.doc && BY[st.doc]) ? st.doc : null;
    } else {
      var sp = new URLSearchParams(location.search);
      var key = normalizeDoc(sp.get('doc'));
      var chk = sp.get('chk'), cs = sp.get('case'), tabp = sp.get('tab');
      S.q = ''; S.homeTag = null; S.homeSub = null; S.detailQuery = ''; S.searchType = 'all';
      S.checks.seg = 'check'; S.checks.cat = '전체'; S.checks.verdict = '전체'; S.checks.open = {}; S.checks.openPrec = {};
      if (key && BY[key]) { S.tab = docTab(key); S.detail = key; }
      else if (chk && CHECK_BY_ID[chk]) { S.tab = 'checks'; S.detail = null; S.checks.seg = 'check'; S.checks.open[chk] = 1; }
      else if (cs && PREC_BY_ID[cs]) { S.tab = 'checks'; S.detail = null; S.checks.seg = 'prec'; S.checks.openPrec[cs] = 1; }
      else if (tabp === 'review') { S.tab = 'review'; S.detail = null; }
      else { S.tab = 'home'; S.detail = null; }
    }
    var qEl = D.getElementById('q'); if (qEl && qEl.value !== S.q) qEl.value = S.q; syncClear();
    if (S.detail) { renderDetail(S.detail); showView('detail'); updateDock(docTab(S.detail)); }
    else {
      if (S.tab === 'detail' || !S.tab) S.tab = 'home';
      renderTab(S.tab); showView(S.tab); updateDock(S.tab);
      if (S.tab !== 'review') D.title = APP_TITLE;
    }
    if (st && st.focusDoc) {
      var el = D.querySelector('#detailBody [data-doc="' + st.focusDoc + '"]'); if (el) el.scrollIntoView({ block: 'start' });
    } else if (st && st.focusCheck) {
      var ce = D.getElementById('chk-' + st.focusCheck);
      if (ce) { ce.classList.add('open'); ce.scrollIntoView({ block: 'start' }); ce.classList.add('flash'); setTimeout(function () { ce.classList.remove('flash'); }, 1600); }
      W.scrollTo(0, 0);
    } else if (st && st.focusCase) {
      var pe = D.getElementById('case-' + st.focusCase);
      if (pe) { pe.classList.add('open'); pe.scrollIntoView({ block: 'start' }); pe.classList.add('flash'); setTimeout(function () { pe.classList.remove('flash'); }, 1600); }
      W.scrollTo(0, 0);
    } else W.scrollTo(0, (st && st.scrollY) || 0);
    syncTopDoc();
  }
  function openDetail(key, push, fromQuery) {
    var it = BY[key]; if (!it) { toast('조문을 찾을 수 없어요'); return; }
    if (S.detail === key) return;
    captureScroll();
    if (!S.detail) {
      var qNow = String(S.q || '').trim();
      S.detailQuery = (fromQuery && qNow) ? qNow : '';
      S.scroll[S.tab] = W.scrollY;
    }
    S.detail = key; renderDetail(key); showView('detail'); updateDock(docTab(key)); W.scrollTo(0, 0); syncTopDoc();
    if (push !== false) pushHistory({ scrollY: 0 });
  }
  function closeDetail() {
    if (!S.detail) return;
    S.detail = null; S.detailQuery = '';
    if (S.tab === 'detail' || !S.tab) S.tab = 'home';
    renderTab(S.tab); showView(S.tab); updateDock(S.tab); W.scrollTo(0, S.scroll[S.tab] || 0); syncTopDoc(); D.title = APP_TITLE;
    replaceHistory({ scrollY: 0, doc: null });
  }
  function switchTab(tab) {
    var wasDetail = !!S.detail;
    if (S.tab === tab && !wasDetail) {
      if (tab === 'laws' && S.laws.cat !== 'all') { captureScroll(); S.laws.cat = 'all'; S.laws.tag = '전체'; S.laws.chapter = '전체'; renderLaws(); W.scrollTo(0, 0); pushHistory(); return; }
      W.scrollTo({ top: 0, behavior: 'smooth' }); return;
    }
    captureScroll();
    if (wasDetail) { S.detail = null; S.detailQuery = ''; } else S.scroll[S.tab] = W.scrollY;
    S.tab = tab;
    if (tab === 'laws') { S.laws.cat = 'all'; S.laws.tag = '전체'; S.laws.chapter = '전체'; }
    renderTab(tab); showView(tab); updateDock(tab); W.scrollTo(0, tab === 'laws' ? 0 : (S.scroll[tab] || 0));
    if (tab !== 'review') D.title = APP_TITLE;
    pushHistory();
  }
  function gotoCheck(id) {
    if (!CHECK_BY_ID[id]) return;
    captureScroll();
    if (S.detail) { S.detail = null; S.detailQuery = ''; }
    S.checks.seg = 'check'; S.checks.cat = '전체'; S.checks.verdict = '전체'; S.checks.open[id] = 1; S.tab = 'checks';
    renderTab('checks'); showView('checks'); updateDock('checks'); W.scrollTo(0, 0);
    pushHistory({ scrollY: 0, focusCheck: id });
    setTimeout(function () { var el = D.getElementById('chk-' + id); if (el) { el.classList.add('open'); el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1600); } }, 40);
  }
  function gotoCase(id) {
    if (!PREC_BY_ID[id]) return;
    captureScroll();
    if (S.detail) { S.detail = null; S.detailQuery = ''; }
    S.checks.seg = 'prec'; S.checks.openPrec[id] = 1; S.tab = 'checks';
    renderTab('checks'); showView('checks'); updateDock('checks'); W.scrollTo(0, 0);
    pushHistory({ scrollY: 0, focusCase: id });
    setTimeout(function () { var el = D.getElementById('case-' + id); if (el) { el.classList.add('open'); el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1600); } }, 40);
  }
  function gotoDocFromAnywhere(key) {
    if (!BY[key]) { toast('조문을 찾을 수 없어요'); return; }
    var cur = S.tab;
    closeJumpSheet();
    openDetail(key, true, false);
  }
  function doJumpDoc(key) {
    var it = BY[key]; if (!it) { toast('해당 조문이 없어요'); return; }
    closeJumpSheet();
    var p = it.p;
    if (p === 'b' || p === 'ba') {
      S.tab = 'bylaw'; S.detail = null; S.detailQuery = ''; S.bylaw.chapter = '전체'; S.bylaw.tag = '전체';
      if (it.a.chapter) S.bylaw.closedCh[it.a.chapter] = false;
      renderBylaw(); showView('bylaw'); updateDock('bylaw'); pushHistory();
    } else {
      S.tab = 'laws'; S.detail = null; S.detailQuery = ''; S.laws.cat = p; S.laws.tag = '전체'; S.laws.chapter = '전체';
      if (p === 'j' && it.a.chapter) S.laws.closedCh[it.a.chapter] = false;
      renderLaws(); showView('laws'); updateDock('laws'); pushHistory();
    }
    setTimeout(function () { scrollToInBody(p === 'b' || p === 'ba' ? 'bylawBody' : 'lawsBody', '[data-doc]', function (x) { return x.getAttribute('data-doc') === key; }, 124); }, 40);
  }
  function scrollToInBody(hostId, selector, filterFn, offset) {
    var host = D.getElementById(hostId); if (!host) return;
    var els = Array.prototype.slice.call(host.querySelectorAll(selector));
    var el = els.filter(filterFn)[0]; if (!el) return;
    var y = el.getBoundingClientRect().top + (W.scrollY || 0) - (offset || 124);
    W.scrollTo(0, Math.max(0, y)); el.classList.add('hit'); setTimeout(function () { el.classList.remove('hit'); }, 1400);
  }
  function doJumpChapter(kind, ch) {
    closeJumpSheet();
    if (kind === 'b') {
      S.tab = 'bylaw'; S.detail = null; S.detailQuery = ''; S.bylaw.chapter = '전체'; S.bylaw.tag = '전체'; S.bylaw.closedCh[ch] = false;
      renderBylaw(); showView('bylaw'); updateDock('bylaw'); pushHistory();
      setTimeout(function () { scrollToInBody('bylawBody', '[data-fold-ch]', function (x) { return x.getAttribute('data-fold-ch') === ch; }, 122); }, 40);
    } else if (kind === 'j') {
      S.tab = 'laws'; S.detail = null; S.detailQuery = ''; S.laws.cat = 'j'; S.laws.tag = '전체'; S.laws.chapter = '전체'; S.laws.closedCh[ch] = false;
      renderLaws(); showView('laws'); updateDock('laws'); pushHistory();
      setTimeout(function () { scrollToInBody('lawsBody', '[data-fold-jch]', function (x) { return x.getAttribute('data-fold-jch') === ch; }, 122); }, 40);
    }
  }

  /* ── 조문 바로가기 시트 ───────────────────────── */
  var jumpLastFocus = null;
  var jumpKind = null;
  var jumpTopKey = '';
  function jumpTitle(kind) { return kind === 'b' ? '관리규약' : kind === 'l' ? '공동주택관리법' : kind === 'd' ? '시행령' : kind === 'j' ? '부산시 준칙' : '선정지침'; }
  function jumpSheetHtml(kind) {
    var pool = LISTS[kind] || [];
    var grab = '<div class="sheet-grab" aria-hidden="true"></div>';
    var close = '<button type="button" class="sheet-close" data-jump-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4"/></svg></button>';
    var h = grab + '<div class="sheet-head"><h2 id="jumpSheetTitle">조문 바로가기 · ' + jumpTitle(kind) + '</h2>' + close + '</div>' +
      '<p class="sheet-lead">' + pool.length + '조 · 초성·키워드·조문 번호로 바로 찾으세요.</p>' +
      '<div class="jump-search">' +
        '<svg class="jq-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.9" cy="10.9" r="6.4"/><path d="M15.7 15.7L20.2 20.2"/></svg>' +
        '<input type="search" class="jump-q" id="jumpQ" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="초성(ㅈㄱㅅㅅ)·키워드·조문 번호 검색" aria-label="조문 검색">' +
        '<button type="button" class="jq-clear" id="jumpQClear" data-jump-qclear aria-label="검색어 지우기" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4"/></svg></button>' +
      '</div>' +
      '<div id="jumpResults" class="jump-results" hidden></div>' +
      '<div id="jumpQuick">';
    if (kind === 'b' || kind === 'j') {
      var chapters = kind === 'b' ? CHAPTERS : J_CHAPTERS;
      h += '<div class="jump-sec">장 목록</div><div class="jump-list">' + chapters.map(function (c) {
        var n = pool.filter(function (it) { return it.a.chapter === c; }).length;
        return '<button type="button" class="jump-item" data-jump-ch="' + esc(c) + '" data-jump-kind="' + kind + '"><span>' + esc(c) + '</span><span class="jn">' + n + '조 ›</span></button>';
      }).join('') + '</div>';
    } else {
      h += '<div class="jump-sec">번호 구간</div><div class="jump-ranges">';
      var max = 0; pool.forEach(function (it) { var m = String(it.t).match(/^(\d+)/); if (m && +m[1] > max) max = +m[1]; });
      for (var s = 1; s <= max; s += 10) {
        var e = Math.min(max, s + 9), target = null;
        for (var i = 0; i < pool.length; i++) { var mm = String(pool[i].t).match(/^(\d+)/); if (mm && +mm[1] >= s && +mm[1] <= e) { target = pool[i]; break; } }
        if (!target) continue;
        h += '<button type="button" class="jump-range" data-jump-doc="' + esc(target.key) + '">' + s + '–' + e + '</button>';
      }
      h += '</div>';
    }
    h += '<div class="jump-sec">조문 번호로 바로 이동</div><div class="jump-go"><input type="text" class="jump-input" id="jumpNo" inputmode="text" autocomplete="off" spellcheck="false" placeholder="번호 (예: 45 또는 45의2)" aria-label="조문 번호"><button type="button" class="jump-go-btn" data-jump-no data-jump-kind="' + kind + '">이동</button></div>';
    h += '</div>';
    return h;
  }
  function jumpEmptyHtml(msg) { return '<div class="empty jump-empty">검색 결과가 없어요<br><span>' + msg + '</span></div>'; }
  function jumpRowHtml(it, o) {
    o = o || {};
    var a = it.a;
    var no = docNoText(it) + (a.chapter ? ' · ' + a.chapter : '');
    var badge = it.p === 'ba' ? 'b-c' : DOCS[it.p].badge;
    var lab = it.p === 'ba' ? '부칙' : DOCS[it.p].short;
    return '<button type="button" class="jres" data-jump-doc="' + esc(it.key) + '">' +
      '<span class="jres-top"><span class="badge ' + badge + '">' + esc(lab) + '</span><span class="jres-no">' + esc(no) + '</span>' + (o.tag ? '<span class="jres-tag">' + esc(o.tag) + '</span>' : '') + '</span>' +
      '<span class="jres-title">' + (o.titleHtml != null ? o.titleHtml : esc(a.title || '')) + '</span>' +
      '<span class="jres-snip">' + (o.snipHtml != null ? o.snipHtml : esc(clipTx(a.summary || firstSent(a.text), 90))) + '</span>' +
      '</button>';
  }
  function kwRank(it, terms) {
    var a = it.a;
    if (!matchAll(artHay(it), terms)) return -1;
    var title = (a.title || '').toLowerCase(), kw = (a.kw || '').toLowerCase(), ch = (a.chapter || '').toLowerCase(),
        no = ((a.no || '') + ' ' + (a.label || '')).toLowerCase(), sum = (a.summary || '').toLowerCase(), txt = (a.text || '').toLowerCase(), sc = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (title.indexOf(t) !== -1) sc += 12;
      if (kw.indexOf(t) !== -1) sc += 8;
      if (ch.indexOf(t) !== -1) sc += 4;
      if (no.indexOf(t) !== -1) sc += 4;
      if (sum.indexOf(t) !== -1) sc += 2;
      if (txt.indexOf(t) !== -1) sc += 1;
    }
    return sc;
  }
  function jumpResultsHtml(kind, s) {
    var pool = LISTS[kind] || [], out = '';
    jumpTopKey = '';
    var numT = parseJumpNo(s);
    if (numT) {
      var hits = [];
      pool.forEach(function (it) {
        if (it.t === numT) hits.push({ it: it, rank: 20 });
        else if (numT.indexOf('의') === -1 && String(it.t).indexOf(numT + '의') === 0) hits.push({ it: it, rank: 10 });
      });
      if (!hits.length) return jumpEmptyHtml('‘' + esc(prettyNo(numT)) + '’ 조문이 ' + esc(jumpTitle(kind)) + '에 없어요.');
      jumpTopKey = hits[0].it.key;
      var numHtml = '<div class="jump-count">조문 번호 <b>' + esc(prettyNo(numT)) + '</b> <span class="jump-count-sub">' + hits.length + '건</span></div><div class="jump-reslist">' +
        hits.map(function (h) { return jumpRowHtml(h.it, { tag: h.rank === 20 ? '번호 일치' : '' }); }).join('') + '</div>';
      return numHtml;
    }
    var terms = termsOf(s);
    if (!terms.length) return '';
    if (isChosungQuery(s)) {
      var cq = terms.join('').replace(/\s+/g, '');
      var titled = [], body = [];
      pool.forEach(function (it) {
        var sc = choScore(it, cq);
        if (sc >= 5) titled.push({ it: it, sc: sc });
        else if (sc === 2) body.push({ it: it, sc: sc });
      });
      var isBody = !titled.length;
      var picks = titled.length ? titled : body;
      picks.sort(function (a, b) { return (b.sc - a.sc) || (numVal(a.it) - numVal(b.it)); });
      if (!picks.length) return jumpEmptyHtml('‘' + esc(s) + '’에 해당하는 조문이 없어요.<br>초성은 자음만으로 찾을 수 있어요. 예: ㅈㄱㅅㅅ → 장기수선충당금');
      jumpTopKey = picks[0].it.key;
      out += '<div class="jump-count">초성 ‘<b>' + esc(s) + '</b>’ 결과 <b>' + picks.length + '</b>건' + (isBody ? '<span class="jump-count-sub">제목 일치 없음 · 본문에서 찾음</span>' : '') + '</div>';
      out += '<div class="jump-reslist">' + picks.slice(0, 40).map(function (r) {
        var a = r.it.a;
        var tag = isBody ? '본문' : (r.sc < 12 ? (r.sc >= 8 ? '핵심어' : '장 제목') : '');
        var snipHtml = isBody ? choHl(choBodySnip(r.it, cq).raw, terms) : choHl(clipTx(a.summary || firstSent(a.text), 90), terms);
        return jumpRowHtml(r.it, { tag: tag, titleHtml: choHl(a.title || '', terms), snipHtml: snipHtml });
      }).join('') + '</div>';
      if (picks.length > 40) out += '<p class="note-line">상위 40건만 보여요. 초성을 더 입력해 보세요.</p>';
      return out;
    }
    var kw = [];
    pool.forEach(function (it) { var sc = kwRank(it, terms); if (sc > 0) kw.push({ it: it, sc: sc }); });
    kw.sort(function (a, b) { return (b.sc - a.sc) || (numVal(a.it) - numVal(b.it)); });
    if (!kw.length) return jumpEmptyHtml('‘' + esc(s) + '’에 해당하는 조문이 없어요.<br>예: 장기수선, 해임, 회계감사, ㅈㄱㅅㅅ');
    jumpTopKey = kw[0].it.key;
    out += '<div class="jump-count">키워드 ‘<b>' + esc(s) + '</b>’ 결과 <b>' + kw.length + '</b>건</div>';
    out += '<div class="jump-reslist">' + kw.slice(0, 40).map(function (r) {
      return jumpRowHtml(r.it, { titleHtml: hl(r.it.a.title || '', terms), snipHtml: hl(snippetFor(r.it, terms), terms) });
    }).join('') + '</div>';
    if (kw.length > 40) out += '<p class="note-line">상위 40건만 보여요. 검색어를 더 구체적으로 입력해 보세요.</p>';
    return out;
  }
  function jumpSetQuery(val) {
    var kind = jumpKind; if (!kind) return;
    var q = String(val == null ? '' : val), s = q.trim();
    var resEl = D.getElementById('jumpResults'), quickEl = D.getElementById('jumpQuick'), clr = D.getElementById('jumpQClear');
    if (clr) clr.hidden = !q;
    if (!resEl || !quickEl) return;
    if (!s) { resEl.hidden = true; resEl.innerHTML = ''; quickEl.hidden = false; jumpTopKey = ''; return; }
    quickEl.hidden = true; resEl.hidden = false;
    resEl.innerHTML = jumpResultsHtml(kind, s);
  }
  function openJumpSheet(kind) {
    if (!LISTS[kind]) return;
    var el = D.getElementById('jumpSheet'); if (!el) return;
    jumpLastFocus = D.activeElement;
    jumpKind = kind;
    var dlg = el.querySelector('.sheet'); if (!dlg) return;
    dlg.innerHTML = jumpSheetHtml(kind);
    el.hidden = false; void el.offsetWidth; el.classList.add('open'); D.documentElement.classList.add('sheet-open');
    try { dlg.focus({ preventScroll: true }); } catch (e) {}
    var inp = D.getElementById('jumpNo');
    if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); jumpByInput(kind); } });
    var q = D.getElementById('jumpQ');
    if (q) q.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); if (jumpTopKey && BY[jumpTopKey]) doJumpDoc(jumpTopKey); }
    });
  }
  function closeJumpSheet() {
    var el = D.getElementById('jumpSheet'); if (!el || el.hidden) return;
    el.classList.remove('open');
    var ins = D.getElementById('installSheet'); if (!ins || ins.hidden) D.documentElement.classList.remove('sheet-open');
    setTimeout(function () { if (!el.classList.contains('open')) el.hidden = true; }, 260);
    var lf = jumpLastFocus; jumpLastFocus = null;
    if (lf && lf.focus && D.contains(lf)) { try { lf.focus({ preventScroll: true }); } catch (e) {} }
  }
  function parseJumpNo(raw) {
    var s = String(raw || '').replace(/\s+/g, '').replace(/^제/, '');
    s = s.replace(/^(\d+)(?:조의|-|의)(\d+)$/, '$1의$2').replace(/조$/, '');
    var m = s.match(/^(\d+)(?:의(\d+))?$/); if (!m) return '';
    return m[2] ? (m[1] + '의' + m[2]) : m[1];
  }
  function jumpByInput(kind) {
    var inp = D.getElementById('jumpNo'); var t = parseJumpNo(inp ? inp.value : '');
    if (!t) { toast('조 번호를 입력해 주세요 (예: 45 또는 45의2)'); return; }
    var key = kind + t;
    if (!BY[key]) { toast(jumpTitle(kind) + '에 제' + t.replace('의', '조의') + '조는 없어요'); return; }
    doJumpDoc(key);
  }

  /* ── 헤더 동작 ────────────────────────────────── */
  var SHARE_VER = '101';
  function shareUrl() {
    var base = location.origin + location.pathname, sp = new URLSearchParams(location.search);
    if (sp.get('doc') || sp.get('chk') || sp.get('case')) return base + location.search;
    return base + '?v=' + SHARE_VER;
  }
  function shareApp() {
    var url = shareUrl();
    if (navigator.share) navigator.share({ title: '서면아이파크 관리규약 법전', text: '서면아이파크 관리규약·공동주택관리법·대조 판례·회의 검토', url: url }).catch(function () {});
    else copyText(url).then(function (ok) { toast(ok ? '앱 주소를 복사했어요' : '주소를 복사하지 못했어요'); });
  }
  function syncClear() { var q = D.getElementById('q'), c = D.getElementById('qClear'); if (q && c) c.hidden = !q.value; }
  function clearSearch() {
    var q = D.getElementById('q'); if (q) q.value = '';
    S.q = ''; S.homeTag = null; S.homeSub = null; S.searchType = 'all'; S.detailQuery = '';
    syncClear(); renderHomeBody(); replaceHistory({ scrollY: 0, doc: null }); if (q) q.focus();
  }
  function applySearchValue(val) {
    var q = D.getElementById('q');
    var prevQ = String(S.q || '').trim(), nextQ = String(val || '').trim();
    var moving = !!S.detail || S.tab !== 'home' || S.homeTag || S.homeSub;
    if (moving) captureScroll();
    var enterSearch = moving || (!prevQ && !!nextQ);
    S.q = val; S.homeTag = null; S.homeSub = null; S.searchType = 'all'; S.detailQuery = '';
    syncClear();
    if (S.detail) S.detail = null;
    if (S.tab !== 'home') { S.tab = 'home'; showView('home'); updateDock('home'); }
    renderHomeBody(); D.title = APP_TITLE; W.scrollTo(0, 0);
    if (enterSearch) pushHistory({ scrollY: 0, doc: null }); else replaceHistory({ scrollY: 0, doc: null });
  }
  function setQueryAndSearch(w) { w = String(w == null ? '' : w); var el = D.getElementById('q'); if (el) el.value = w; applySearchValue(w); addRecentQ(w); renderHomeBody(); }
  function syncSampleText() {
    var ta = D.getElementById('reviewText'); if (ta) S.review.text = ta.value;
  }

  /* ── 전역 이벤트 ──────────────────────────────── */
  function bindGlobal() {
    D.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var el;
      var js = D.getElementById('jumpSheet'); if (js && t === js) { closeJumpSheet(); return; }
      var ins = D.getElementById('installSheet'); if (ins && t === ins) { closeInstallSheet(); return; }
      if ((el = t.closest('[data-retry]'))) { FAILED = false; LOADING = null; load().then(afterLoad).catch(afterFail); return; }
      if ((el = t.closest('[data-install]'))) { startInstall(); return; }
      if ((el = t.closest('[data-install-close]'))) { closeInstallSheet(); return; }
      if ((el = t.closest('[data-copy-url]'))) { copyText(installUrl()).then(function (ok) { toast(ok ? '주소를 복사했어요' : '복사하지 못했어요'); }); return; }
      if ((el = t.closest('[data-open-browser]'))) {
        var url = installUrl().replace(/^https?:\/\//, '');
        location.href = 'intent://' + url + '#Intent;scheme=https;package=com.android.chrome;end';
        return;
      }
      if ((el = t.closest('[data-hdr-fs]'))) { cycleFs(); return; }
      if ((el = t.closest('[data-hdr-theme]'))) { toggleTheme(); return; }
      if ((el = t.closest('[data-hdr-share]'))) { shareApp(); return; }
      if ((el = t.closest('[data-qclear]'))) { clearSearch(); return; }
      if ((el = t.closest('[data-goto-review]'))) { switchTab('review'); return; }
      if ((el = t.closest('.dbtn[data-tab]'))) { switchTab(el.getAttribute('data-tab')); return; }
      if ((el = t.closest('[data-jump-open]'))) { openJumpSheet(el.getAttribute('data-jump-open')); return; }
      if ((el = t.closest('[data-jump-close]'))) { closeJumpSheet(); return; }
      if ((el = t.closest('[data-jump-qclear]'))) { var jq0 = D.getElementById('jumpQ'); if (jq0) { jq0.value = ''; jq0.focus(); } jumpSetQuery(''); return; }
      if ((el = t.closest('[data-jump-ch]'))) { doJumpChapter(el.getAttribute('data-jump-kind'), el.getAttribute('data-jump-ch')); return; }
      if ((el = t.closest('[data-jump-doc]'))) { doJumpDoc(el.getAttribute('data-jump-doc')); return; }
      if ((el = t.closest('[data-jump-no]'))) { jumpByInput(el.getAttribute('data-jump-kind')); return; }
      if ((el = t.closest('[data-fold-ch]'))) { var c1 = el.getAttribute('data-fold-ch'); S.bylaw.closedCh[c1] = !S.bylaw.closedCh[c1]; var y1 = W.scrollY; renderBylaw(); W.scrollTo(0, y1); return; }
      if ((el = t.closest('[data-fold-jch]'))) { var c2 = el.getAttribute('data-fold-jch'); S.laws.closedCh[c2] = !S.laws.closedCh[c2]; var y2 = W.scrollY; renderLaws(); W.scrollTo(0, y2); return; }
      if ((el = t.closest('[data-bchap]'))) { S.bylaw.chapter = el.getAttribute('data-bchap'); renderBylaw(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-btag]'))) { S.bylaw.tag = el.getAttribute('data-btag'); renderBylaw(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-jchap]'))) { S.laws.chapter = el.getAttribute('data-jchap'); renderLaws(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-law-cat]'))) { S.laws.cat = el.getAttribute('data-law-cat'); S.laws.chapter = '전체'; renderLaws(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-law-tag]'))) { S.laws.tag = el.getAttribute('data-law-tag'); renderLaws(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-home-law]'))) {
        var k = el.getAttribute('data-home-law'); captureScroll();
        if (S.detail) S.detail = null;
        if (k === 'b') { S.tab = 'bylaw'; renderBylaw(); showView('bylaw'); updateDock('bylaw'); }
        else { S.tab = 'laws'; S.laws.cat = k; S.laws.tag = '전체'; S.laws.chapter = '전체'; renderLaws(); showView('laws'); updateDock('laws'); }
        W.scrollTo(0, 0); pushHistory(); return;
      }
      if ((el = t.closest('[data-home-tag]'))) {
        var tg = el.getAttribute('data-home-tag');
        S.homeTag = (S.homeTag === tg) ? null : tg; S.q = ''; S.homeSub = null; var qi = D.getElementById('q'); if (qi) qi.value = '';
        syncClear(); renderHomeBody(); W.scrollTo(0, 0); pushHistory(); return;
      }
      if ((el = t.closest('[data-home-sub]'))) { S.homeSub = el.getAttribute('data-home-sub') === 'home' ? null : 'bm'; renderHomeBody(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-stype]'))) { S.searchType = el.getAttribute('data-stype'); renderHomeBody(); if (D.getElementById('searchFilterbar')) { var sf = D.getElementById('searchFilterbar'); sf.scrollIntoView({ block: 'start' }); } return; }
      if ((el = t.closest('[data-qchip]'))) { setQueryAndSearch(el.getAttribute('data-qchip')); return; }
      if ((el = t.closest('[data-qdel]'))) { removeRecentQ(el.getAttribute('data-qdel')); renderHomeBody(); return; }
      if ((el = t.closest('[data-rq-clear-all]'))) { S.recentQ = []; lsSet('rq', []); renderHomeBody(); return; }
      if ((el = t.closest('[data-faq-toggle]'))) { S.faqOpen = !S.faqOpen; renderHomeBody(); if (S.faqOpen) applyFaqFilter(); return; }
      if ((el = t.closest('[data-faq-cat-filter]'))) { S.faqCat = el.getAttribute('data-faq-cat-filter'); Array.prototype.forEach.call(D.querySelectorAll('.fcat-chip'), function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-faq-cat-filter') === S.faqCat ? 'true' : 'false'); }); applyFaqFilter(); return; }
      if ((el = t.closest('[data-faqq-clear]'))) { S.faqQ = ''; var fq = D.getElementById('faqQ'); if (fq) { fq.value = ''; fq.focus(); } applyFaqFilter(); return; }
      if ((el = t.closest('.qc-item[data-faq-cat]'))) {
        var ck = el.getAttribute('data-check'), dc = el.getAttribute('data-doc');
        if (ck && CHECK_BY_ID[ck]) { gotoCheck(ck); return; }
        if (dc && BY[dc]) { openDetail(dc, true, false); return; }
        return;
      }
      if ((el = t.closest('[data-stype]')) ) return;
      if ((el = t.closest('[data-seg]'))) { S.checks.seg = el.getAttribute('data-seg'); renderChecks(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-chk-cat]'))) { S.checks.cat = el.getAttribute('data-chk-cat'); renderChecks(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-chk-verdict]'))) { S.checks.verdict = el.getAttribute('data-chk-verdict'); renderChecks(); W.scrollTo(0, 0); pushHistory(); return; }
      if ((el = t.closest('[data-chk-toggle]'))) {
        var id = el.getAttribute('data-chk-toggle'); S.checks.open[id] = !S.checks.open[id];
        var card = D.getElementById('chk-' + id);
        if (card) { card.classList.toggle('open', !!S.checks.open[id]); el.setAttribute('aria-expanded', S.checks.open[id] ? 'true' : 'false'); }
        replaceHistory(); return;
      }
      if ((el = t.closest('[data-chk-all]'))) {
        var cards = D.querySelectorAll('#checksBody .chk'); if (!cards.length) return;
        var anyClosed = Array.prototype.some.call(cards, function (c) { return !c.classList.contains('open'); });
        Array.prototype.forEach.call(cards, function (c) { var cid = c.getAttribute('data-chk'); S.checks.open[cid] = anyClosed; c.classList.toggle('open', anyClosed); var hb = c.querySelector('.chk-head'); if (hb) hb.setAttribute('aria-expanded', anyClosed ? 'true' : 'false'); });
        el.textContent = anyClosed ? '전체 접기' : '전체 펼치기'; el.setAttribute('aria-pressed', anyClosed ? 'true' : 'false'); replaceHistory(); return;
      }
      if ((el = t.closest('[data-case-toggle]'))) {
        var pid = el.getAttribute('data-case-toggle'); S.checks.openPrec[pid] = !S.checks.openPrec[pid];
        var pc = D.getElementById('case-' + pid); if (pc) { pc.classList.toggle('open', !!S.checks.openPrec[pid]); el.setAttribute('aria-expanded', S.checks.openPrec[pid] ? 'true' : 'false'); }
        replaceHistory(); return;
      }
      if ((el = t.closest('[data-prec-all]'))) {
        var pcards = D.querySelectorAll('#checksBody .case'); if (!pcards.length) return;
        var pClosed = Array.prototype.some.call(pcards, function (c) { return !c.classList.contains('open'); });
        Array.prototype.forEach.call(pcards, function (c) { var id2 = c.getAttribute('data-casecard'); S.checks.openPrec[id2] = pClosed; c.classList.toggle('open', pClosed); var hb2 = c.querySelector('.case-head'); if (hb2) hb2.setAttribute('aria-expanded', pClosed ? 'true' : 'false'); });
        el.textContent = pClosed ? '전체 접기' : '전체 펼치기'; el.setAttribute('aria-pressed', pClosed ? 'true' : 'false'); replaceHistory(); return;
      }
      if ((el = t.closest('[data-check]'))) { gotoCheck(el.getAttribute('data-check')); return; }
      if ((el = t.closest('[data-case]'))) { gotoCase(el.getAttribute('data-case')); return; }
      if ((el = t.closest('[data-doc]'))) {
        var dk = el.getAttribute('data-doc');
        if (el.classList.contains('art') || el.classList.contains('res-chk') || el.classList.contains('jumpcard')) {
          openDetail(dk, true, el.classList.contains('art') && S.tab === 'home' && !!String(S.q || '').trim());
        } else if (el.classList.contains('dtnav-btn')) { openDetail(dk, true, false); }
        else { openDetail(dk, true, false); }
        return;
      }
      if ((el = t.closest('[data-dt-back]'))) { closeDetail(); return; }
      if ((el = t.closest('[data-bm-toggle]'))) { var bk = el.getAttribute('data-bm-toggle'); toggleBm(bk); updateDetailBmBtn(); return; }
      if ((el = t.closest('[data-bmc]'))) { toggleBm(el.getAttribute('data-bmc')); renderHomeBody(); return; }
      if ((el = t.closest('[data-copy-text]'))) { copyArticleText(el.getAttribute('data-copy-text')); return; }
      if ((el = t.closest('[data-copy-link]'))) { copyText(articleUrl(el.getAttribute('data-copy-link'))).then(function (ok) { toast(ok ? '조문 링크를 복사했어요' : '링크를 복사하지 못했어요'); }); return; }
      if ((el = t.closest('[data-copy-chk]'))) { copyCheckSummary(el.getAttribute('data-copy-chk')); return; }
      if ((el = t.closest('[data-copy-chk-link]'))) { copyText(chkUrl(el.getAttribute('data-copy-chk-link'))).then(function (ok) { toast(ok ? '체크 카드 링크를 복사했어요' : '링크를 복사하지 못했어요'); }); return; }
      if ((el = t.closest('[data-scroll-to]'))) { var sec = D.getElementById(el.getAttribute('data-scroll-to')); if (sec) W.scrollTo(0, sec.getBoundingClientRect().top + (W.scrollY || 0) - 120); return; }
      // 회의 검토
      if ((el = t.closest('[data-review-clear]'))) { S.review.text = ''; S.review.fileName = ''; S.review.note = ''; S.review.result = null; S.review.pfFilter = 'all'; S.review.pdf = null; S.review.preview = null; S.review.pageIdx = 0; S.review.showInput = false; pvCloseViewer(); renderReview(); return; }
      if ((el = t.closest('[data-review-texttoggle]'))) {
        S.review.showInput = !S.review.showInput;
        var tw = D.getElementById('rvTextWrap');
        if (tw) tw.hidden = !S.review.showInput;
        el.setAttribute('aria-expanded', S.review.showInput ? 'true' : 'false');
        el.innerHTML = (S.review.showInput ? '텍스트 입력 접기' : '텍스트 직접 입력') + FOLD_CHEV;
        if (S.review.showInput) { var rta = D.getElementById('reviewText'); if (rta) { try { rta.focus(); } catch (e) {} } }
        return;
      }
      // 노란 하이라이트를 누르면 줌 뷰어를 열지 않고 바로 해당 진단 카드/맞춤법 점검 행으로 이동
      if ((el = t.closest('[data-jump-kind]'))) { e.preventDefault(); e.stopPropagation(); pvHandleJump(el.getAttribute('data-jump-kind'), el.getAttribute('data-jump-id')); return; }
      if ((el = t.closest('[data-pv-open-cur]'))) { if (!S.review.viewer) pvOpenViewer(S.review.pageIdx | 0); return; }
      if ((el = t.closest('[data-pv-open]'))) { if (!S.review.viewer) pvOpenViewer(+el.getAttribute('data-pv-open')); return; }
      if ((el = t.closest('[data-pv-page]'))) { if (PV_CTL.inline) pvScrollToPage(PV_CTL.inline, +el.getAttribute('data-pv-page') || 0, true); return; }
      if ((el = t.closest('[data-pv-all]'))) { if (PV_CTL.inline) pvRenderAll(PV_CTL.inline); return; }
      if ((el = t.closest('[data-pv-close]'))) { pvCloseViewer(); return; }
      if ((el = t.closest('[data-pv-zoom]'))) { pvSetZoom(+el.getAttribute('data-pv-zoom') || 0); return; }
      if (t.id === 'pvModal' || t.id === 'pvModalScroll') { pvCloseViewer(); return; }
      if ((el = t.closest('[data-pf-filter]'))) { S.review.pfFilter = el.getAttribute('data-pf-filter') || 'all'; renderReview(); var pfs = D.getElementById('pfSection'); if (pfs) pfs.scrollIntoView({ block: 'start' }); return; }
      if ((el = t.closest('[data-review-run]'))) {
        syncSampleText();
        var txt = String(S.review.text || '').trim();
        if (txt.length < 12) { toast('검토할 회의자료를 붙여넣거나 파일을 올려 주세요'); return; }
        S.review.result = analyzeText(txt); buildReviewPreview(); S.review.pageIdx = firstIssuePageIdx(); renderReview();
        setTimeout(function () { var sc = D.querySelector('.rv-sumcard'); if (sc) sc.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30);
        return;
      }
      if ((el = t.closest('[data-find-toggle]'))) {
        var fi = el.getAttribute('data-find-toggle'), cardF = D.querySelector('.rv-find[data-find="' + fi + '"]');
        if (cardF) {
          var op = cardF.classList.toggle('open');
          Array.prototype.forEach.call(D.querySelectorAll('[data-find-toggle="' + fi + '"]'), function (b) {
            b.setAttribute('aria-expanded', op ? 'true' : 'false');
            if (b.classList.contains('rvf-more')) b.innerHTML = (op ? '법리 접기' : '근거·법리 보기') + FOLD_CHEV;
          });
        }
        return;
      }
      if ((el = t.closest('[data-copy-review]'))) { copyReviewSummary(); return; }
    });

    D.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'q') { applySearchValue(t.value); return; }
      if (t.id === 'jumpQ') { jumpSetQuery(t.value); return; }
      if (t.id === 'faqQ') { S.faqQ = t.value; applyFaqFilter(); return; }
      if (t.id === 'reviewText') { S.review.text = t.value; if (S.review.pdf) { S.review.pdf = null; S.review.preview = null; } var m = D.querySelector('.rv-meta'); if (m) m.textContent = (t.value ? t.value.length.toLocaleString() + '자 입력됨' : '입력된 내용 없음'); return; }
      if (t.hasAttribute && t.hasAttribute('data-bmemo')) { setBmMemo(t.getAttribute('data-bmemo'), t.value); return; }
    });
    D.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'reviewFile') { var f = t.files && t.files[0]; handleFile(f).catch(function () { S.review.note = '파일을 읽지 못했어요. 다른 형식(.hwp·.hwpx·.pdf·.txt)이나 텍스트 붙여넣기를 이용해 주세요.'; renderReview(); }); }
    });
    D.addEventListener('keydown', function (e) {
      if (S.review.viewer) {
        if (e.key === 'Escape') { e.preventDefault(); pvCloseViewer(); return; }
        var vsc = D.getElementById('pvModalScroll');
        if (vsc && (e.key === 'ArrowDown' || e.key === 'PageDown')) { e.preventDefault(); try { vsc.scrollBy({ top: Math.round(vsc.clientHeight * 0.85), behavior: 'smooth' }); } catch (er) { vsc.scrollTop += vsc.clientHeight * 0.85; } return; }
        if (vsc && (e.key === 'ArrowUp' || e.key === 'PageUp')) { e.preventDefault(); try { vsc.scrollBy({ top: -Math.round(vsc.clientHeight * 0.85), behavior: 'smooth' }); } catch (er) { vsc.scrollTop -= vsc.clientHeight * 0.85; } return; }
      }
      if (e.key === 'Escape') { closeJumpSheet(); closeInstallSheet(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && (e.target.classList.contains('rvf-sum') || e.target.classList.contains('pv-hl') || e.target.getAttribute('data-pv-open') != null)) { e.preventDefault(); e.target.click(); }
    });
    W.addEventListener('scroll', function () { syncTopDoc(); }, { passive: true });
    W.addEventListener('resize', function () { if (S.review.viewer) { try { pvLayoutViewer(); } catch (e) {} } });
    W.addEventListener('popstate', function (ev) { if (DATA) applyState(ev.state); });
    W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; });
    W.addEventListener('appinstalled', function () { installEvt = null; toast('앱을 설치했어요'); syncInstallUI(); });
  }

  /* ── 시작 ─────────────────────────────────────── */
  function afterLoad() {
    var d = DATA;
    getBm(); getRecent(); getMemos(); getRecentQ(); getFs(); getThemeInit();
    updateFsBtn(); updateThemeBtn(); syncInstallUI();
    if (S.q) { var qe = D.getElementById('q'); if (qe) qe.value = S.q; }
    syncClear();
    if (S.detail && BY[S.detail]) { renderDetail(S.detail); showView('detail'); updateDock(docTab(S.detail)); }
    else { renderTab(S.tab || 'home'); showView(S.tab || 'home'); updateDock(S.tab || 'home'); }
    if (S.tab === 'home' && S.homeSub === 'bm') W.scrollTo(0, 0);
  }
  function getThemeInit() {
    var t = D.documentElement.getAttribute('data-theme') || 'light';
    S.theme = t;
    var f = +(D.documentElement.getAttribute('data-fs') || 0) || 0; S.fs = f;
  }
  function afterFail() {
    var body = D.getElementById('homeBody');
    if (body) body.innerHTML = '<div class="empty loaderr"><p>법전 자료를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p><button type="button" class="retrybtn" data-retry>다시 불러오기</button></div>';
    showView('home'); updateDock('home');
  }
  function init() {
    bindGlobal();
    load().then(function () {
      var sp0 = new URLSearchParams(location.search);
      var hasParams = !!(sp0.get('doc') || sp0.get('chk') || sp0.get('case') || sp0.get('tab'));
      if (history.state && history.state.smipLaw && !hasParams) applyState(history.state); else applyState(null);
      afterLoad();
    }).catch(afterFail);
    if ('serviceWorker' in navigator) {
      W.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
    }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
