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
    review: { text: '', fileName: '', result: null, busy: false, note: '' },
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
          return '<button type="button" class="prow" data-case="' + esc(p.id) + '"><span class="prow-top"><b>' + esc(p.caseNo) + '</b><span>' + esc(p.court + (p.date ? ' · ' + p.date : '')) + '</span></span><span class="prow-t">' + esc(p.title) + '</span><span class="prow-h">' + esc(clipTx(p.point || p.holding, 120)) + '</span></button>';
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
    lines.push('— 서면아이파크 관리규약 법전 · 회의 검토 (참고용, 최종 확인은 전문가·관할관청)');
    copyText(lines.join('\n')).then(function (ok) { toast(ok ? '검토 요약을 복사했어요' : '복사하지 못했어요'); });
  }

  /* ── 회의 검토 (100% 브라우저 규칙 엔진) ───────── */
  var SAMPLES = [
    { label: '예시: 장기수선충당금 일반 수선 집행 안건', text: '2026년 12월 정기 입주자대표회의 안건\n\n제3호 안건: 장기수선충당금 집행의 건\n1. 사업명: 101동~105동 공용복도 도배 및 도장 공사\n2. 예정금액: 48,500,000원 (부가가치세 포함)\n3. 재원: 장기수선충당금\n4. 사업자: (주)새벽도장 (견적 2개 비교)\n5. 사유: 입주 8년차로 복도 벽지 오염이 심하여 일반 수선이 필요함.\n\n의결: 출석 동별 대표자 과반수의 찬성으로 원안 가결함.\n\n※ 참고: 2026년 장기수선계획서에는 건물 내부 복도 도배·도장 항목이 포함되어 있지 않았고, 장기수선계획의 검토·조정은 별도로 하지 않았음. 회의 공고는 3일 전 게시판에 올렸고 참석자는 14명 중 9명이었음.' },
    { label: '예시: 기존 청소업체 수의계약 재계약 안건', text: '입주자대표회의 임시회의 안건\n\n안건명: 기존 청소 용역업체 (주)맑은환경과의 재계약(수의계약) 승인의 건\n\n1. 현행 계약: 2025.1.1.~2026.12.31., 월 21,800,000원, (주)맑은환경\n2. 재계약 기간: 2027.1.1.~2028.12.31. (2년), 월 22,900,000원\n3. 절차: 계약만료 60일 전 사업수행실적 평가 실시(88점), 홈페이지와 게시판에 7일간 평가결과 게시, 전체 입주자등 1,250명 중 이의신청 95명(약 7.6%) 접수.\n4. 이의신청이 10분의 1 미만이므로 입주자대표회의 의결로 재계약하고자 함.\n\n위 안건은 수의계약 방법으로 2027년 1월 1일부터 기존 사업자와 재계약하는 내용으로 입주자대표회의 의결을 거쳐 확정한다.' },
    { label: '예시: 동별대표자 해임 발의 공고', text: '제5선거구 동별 대표자 해임 발의 공고문\n\n1. 대상: 제5선거구(110동, 111동 1~2라인) 동별 대표자 김○○\n2. 해임 사유: 관리비를 횡령하고 공동주택관리법령 및 관리규약을 위반하였음.\n3. 발의: 해당 선거구 입주자 120명 중 14명의 서면동의를 받아 선거관리위원회에 해임 절차를 요청함.\n4. 향후 일정: 소명자료 제출 기간 5일, 해임사유와 소명자료는 투표일 10일 전 공개, 투표는 선관위가 20일 이내 실시.\n5. 해임투표는 해당 선거구 전체 입주자등의 과반수가 투표하고 투표자 과반수 찬성으로 해임한다.\n6. 해임 투표 공고일부터 대상자의 직무는 정지된다.' }
  ];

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
      if (s.length > 260) s = clipTx(s, 220);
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
    return { findings: findings, potential: potential, counts: counts, len: raw.length, at: Date.now() };
  }

  /* ── 파일 읽기 (PDF·HWPX·텍스트) ──────────────── */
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
    var out = [];
    for (var i = 1; i <= doc.numPages; i++) {
      var page = await doc.getPage(i);
      var tc = await page.getTextContent();
      out.push(tc.items.map(function (x) { return x.str; }).join(' '));
    }
    return { text: out.join('\n'), pages: doc.numPages };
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
  async function handleFile(file) {
    if (!file) return;
    var name = file.name || '첨부파일';
    var ext = (name.split('.').pop() || '').toLowerCase();
    S.review.fileName = name;
    if (ext === 'txt' || ext === 'md' || ext === 'csv') {
      var t = await readTextFile(file); S.review.text = t; S.review.note = name + ' 불러옴 (' + t.length.toLocaleString() + '자)';
    } else if (ext === 'pdf') {
      toast('PDF에서 글자를 읽는 중…');
      var r = await extractPdf(file);
      if (String(r.text || '').replace(/\s+/g, '').length < 40) {
        S.review.note = '스캔 이미지 PDF로 보여 글자를 읽지 못했어요. 텍스트를 복사해 붙여넣거나 몽이에게 채팅으로 보내 주세요.';
      } else { S.review.text = r.text; S.review.note = name + ' · ' + r.pages + '쪽에서 글자 추출 (' + r.text.length.toLocaleString() + '자)'; }
    } else if (ext === 'hwpx') {
      toast('HWPX 문서를 읽는 중…');
      var t2 = await extractHwpx(file); S.review.text = t2; S.review.note = name + '에서 글자 추출 (' + t2.length.toLocaleString() + '자)';
    } else if (ext === 'hwp') {
      S.review.note = '구형 HWP 파일(.hwp)은 브라우저에서 직접 읽을 수 없어요. 한글에서 PDF 또는 HWPX로 저장해 올리거나, 내용을 복사해 붙여넣어 주세요.';
    } else {
      S.review.note = '지원하지 않는 형식이에요. txt·md·csv·pdf·hwpx 파일이나 텍스트 붙여넣기를 이용해 주세요.';
    }
    renderReview();
  }

  /* ── 회의 검토 화면 ───────────────────────────── */
  function renderReview() {
    var body = D.getElementById('reviewBody'); if (!body || !DATA) return;
    var st = S.review, r = st.result;
    var h = '<div class="vhead"><h2>회의 검토</h2><p>아파트 회의자료를 붙여넣거나 파일을 올리면 관리규약·공동주택관리법·시행령·부산시 준칙·선정지침에 비추어 적법성과 잠재 쟁점을 자동 진단합니다.</p><div class="vmeta">100% 브라우저 처리 · 서버 전송 없음 · 무료 · 횟수 제한 없음</div></div>';
    h += '<div class="rv-samples"><div class="rv-label">예시로 바로 해보기</div><div class="rv-sample-row">' +
      SAMPLES.map(function (s, i) { return '<button type="button" class="chip rv-sample" data-sample="' + i + '">' + esc(s.label) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="rv-box"><textarea id="reviewText" class="rv-text" rows="9" placeholder="회의 공고문·안건·회의록·카톡 공지를 여기에 붙여넣으세요. 예) ‘장기수선충당금 48,500,000원 공사 집행의 건…’" aria-label="검토할 회의자료">' + esc(st.text || '') + '</textarea>' +
      '<div class="rv-tools">' +
        '<label class="rv-file"><input type="file" id="reviewFile" accept=".txt,.md,.csv,.pdf,.hwpx,.hwp" hidden>📎 파일 올리기 (txt·pdf·hwpx)</label>' +
        '<button type="button" class="rv-btn ghost" data-review-clear>지우기</button>' +
        '<button type="button" class="rv-btn primary" data-review-run>진단하기</button>' +
      '</div>' +
      (st.note ? '<div class="rv-note">' + esc(st.note) + '</div>' : '') +
      '<div class="rv-meta">' + (st.text ? esc(st.text.length.toLocaleString()) + '자 입력됨' : '입력된 내용 없음') + '</div></div>';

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
          h += '<article class="card rv-find" data-find="' + idx + '">' +
            '<div class="rvf-top"><span class="vbadge v-' + v + '">' + esc(f.verdict) + '</span><span class="rvf-n">' + (idx + 1) + '</span><button type="button" class="rvf-more" data-find-toggle="' + idx + '" aria-expanded="false">근거·법리 보기' + FOLD_CHEV + '</button></div>' +
            '<h3 class="rvf-title">' + esc(f.title) + '</h3>' +
            '<div class="rvf-excerpt"><span class="rvf-ex-k">자료 문장</span><p>' + esc(f.excerpt).replace(/⟦/g, '<mark>').replace(/⟧/g, '</mark>') + '</p></div>' +
            '<p class="rvf-sum">' + esc(clipTx(f.summary, 190)) + '</p>' +
            '<div class="rvf-chips"><div class="refchips">' + refBtns + '</div></div>' +
            '<div class="rvf-fold"><div class="rvf-fold-in">' +
              '<div class="blk points"><h4>왜 문제가 되나</h4><ul>' + arr(an.binding).concat(arr(an.penalty)).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="blk probs"><h4>결의 효력·리스크</h4><ul>' + arr(an.effect).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="blk acts"><h4>실무 확인 포인트</h4><ul>' + arr(an.action).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
              (precs.length ? '<div class="blk refs precs"><h4>관련 판례</h4>' + precs.map(function (p) { return '<button type="button" class="prow" data-case="' + esc(p.id) + '"><span class="prow-top"><b>' + esc(p.caseNo) + '</b><span>' + esc(p.court + (p.date ? ' · ' + p.date : '')) + '</span></span><span class="prow-t">' + esc(p.title) + '</span><span class="prow-h">' + esc(clipTx(p.point || p.holding, 110)) + '</span></button>'; }).join('') + '</div>' : '') +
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
    } else {
      h += '<div class="card rv-guide"><h3>이렇게 진단합니다</h3><ul>' +
        '<li>관리규약·공동주택관리법·시행령·부산시 준칙·선정지침의 53개 대조 항목과 60여 개 규칙(금액 500만원, 5일·7일·10일·60일 공고, 과반수·3분의 2·1/10 정족수, 재계약·외부회계감사·용도 외 사용 등)으로 검사합니다.</li>' +
        '<li>위법이 보이지 않아도 <b>의결정족수·사전공고·이해충돌·계약방법·증빙·공개·재심의</b> 같은 잠재 쟁점을 항상 함께 보여 줍니다.</li>' +
        '<li>각 항목에는 4단 법리(구속력 / 형사·행정제재 / 결의 효력 / 실무 포인트), 근거 조문 칩, 관련 판례가 붙습니다. 조문 칩을 누르면 원문으로 바로 이동합니다.</li></ul></div>';
    }
    h += '<p class="rv-honest">※ 스캔 이미지 PDF나 사실관계가 복잡한 분쟁은 글자 인식이 안 되거나 규칙 엔진이 놓칠 수 있어요. 그런 자료는 채팅(몽이)으로 보내 주시면 더 깊게 검토해 드립니다. 이 결과는 참고용이며 최종 판단은 변호사·회계사·관할 구청에 확인하세요.</p>';
    body.innerHTML = h;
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
      if ((el = t.closest('[data-sample]'))) {
        var si = +el.getAttribute('data-sample'); syncSampleText();
        S.review.text = SAMPLES[si].text; S.review.fileName = '예시 자료'; S.review.note = '예시 자료를 불러왔어요. 아래 [진단하기]를 누르거나 바로 결과를 확인하세요.'; S.review.result = null;
        renderReview(); W.scrollTo(0, 0);
        var rt = D.getElementById('reviewText'); if (rt) rt.focus();
        return;
      }
      if ((el = t.closest('[data-review-clear]'))) { S.review.text = ''; S.review.fileName = ''; S.review.note = ''; S.review.result = null; renderReview(); return; }
      if ((el = t.closest('[data-review-run]'))) {
        syncSampleText();
        var txt = String(S.review.text || '').trim();
        if (txt.length < 12) { toast('검토할 회의자료를 붙여넣거나 예시를 눌러 주세요'); return; }
        S.review.result = analyzeText(txt); renderReview();
        setTimeout(function () { var sc = D.querySelector('.rv-sumcard'); if (sc) sc.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30);
        return;
      }
      if ((el = t.closest('[data-find-toggle]'))) {
        var fi = el.getAttribute('data-find-toggle'), cardF = D.querySelector('.rv-find[data-find="' + fi + '"]');
        if (cardF) { var op = cardF.classList.toggle('open'); el.setAttribute('aria-expanded', op ? 'true' : 'false'); el.innerHTML = (op ? '법리 접기' : '근거·법리 보기') + FOLD_CHEV; }
        return;
      }
      if ((el = t.closest('[data-copy-review]'))) { copyReviewSummary(); return; }
    });

    D.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'q') { applySearchValue(t.value); return; }
      if (t.id === 'jumpQ') { jumpSetQuery(t.value); return; }
      if (t.id === 'faqQ') { S.faqQ = t.value; applyFaqFilter(); return; }
      if (t.id === 'reviewText') { S.review.text = t.value; var m = D.querySelector('.rv-meta'); if (m) m.textContent = (t.value ? t.value.length.toLocaleString() + '자 입력됨' : '입력된 내용 없음'); return; }
      if (t.hasAttribute && t.hasAttribute('data-bmemo')) { setBmMemo(t.getAttribute('data-bmemo'), t.value); return; }
    });
    D.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'reviewFile') { var f = t.files && t.files[0]; handleFile(f).catch(function () { S.review.note = '파일을 읽지 못했어요. 다른 형식(txt·pdf·hwpx)이나 텍스트 붙여넣기를 이용해 주세요.'; renderReview(); }); }
    });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeJumpSheet(); closeInstallSheet(); } });
    W.addEventListener('scroll', function () { syncTopDoc(); }, { passive: true });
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
