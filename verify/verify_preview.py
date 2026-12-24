# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — 회의 검토 업로드 우선 UI · 원문 미리보기(노란 하이라이트) · 줌 뷰어 검증
사용: python3 verify/verify_preview.py [local|live]
검증(390×844, 라이트·다크):
  1) 깨끗한 업로드 우선 상단 — 100% 브라우저 처리/예시 3종 제거, 큰 textarea 기본 숨김,
     📎 파일 올리기·지우기·진단하기 + 지원 형식, '텍스트 직접 입력' 토글로만 textarea 열림
  2) 텍스트/한글 → A4 흰 문서 시트 + 노란 하이라이트 <mark>, 문제 있는 쪽 pill
  3) PDF → PDF.js 실제 페이지 canvas(scale 2.0) + 노란 하이라이트 사각형 오버레이
  4) 페이지 탭 → 전체 화면 줌 뷰어(쪽 표시·노란 표시 건수·−/100%/+·닫기, 200% 확대에서도 오버레이 정렬)
  5) 조항별 상세 진단 '장기수선충당금 용도 외 사용 금지' — 접힘 미리보기, 누르면 펼쳐져
     법령 설명 100% 전문(말줄임 없음) + 4단 법리·판례 전문 표시
  6) 다크 모드에서도 문서 시트는 흰 종이 유지, pageerror 0 · 가로 넘침 0
증빙: verify/preview-1-clean-top-light.png, preview-2-highlight-sheet-light.png,
      preview-3-zoom-lightbox.png, preview-4-full-summary-expanded.png,
      preview-5-pdf-highlight.png, preview-6-pdf-zoom.png,
      clean-1-review-light.png, clean-2-review-dark.png, clean-3-full-summary-expanded.png,
      preview_check_{mode}.json
"""
import asyncio, os, sys, json, threading, functools, tempfile
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/libs/root/usr/lib/x86_64-linux-gnu:/workspace/libs/usr/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
ROOT = "/workspace/seomyeon-ipark-law"
VERIFY = os.path.join(ROOT, "verify")
UA = "Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

if MODE == "local":
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = "http://127.0.0.1:%d/" % srv.server_address[1]
else:
    BASE = "https://kikikikida-source.github.io/seomyeon-ipark-law/"

PDF_HTML = """<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
body { font-family: 'Noto Sans CJK KR', 'Noto Sans KR', sans-serif; font-size: 13.5pt; line-height: 1.85; color: #111; margin: 0; }
h2 { font-size: 20pt; margin: 0 0 14px; }
h3 { font-size: 15pt; margin: 18px 0 6px; }
p { margin: 4px 0; }
.brk { break-after: page; page-break-after: always; }
</style></head><body>
<div class="brk">
<h2>2026년 12월 정기 입주자대표회의 회의 공고문</h2>
<p>서면아이파크 관리단 입주자대표회의</p>
<p>회의일시: 2026년 12월 30일(화) 오후 7시</p>
<p>장소: 관리동 2층 회의실</p>
<h3>안건 1호: 장기수선충당금 집행의 건</h3>
<p>1. 사업명: 101동~105동 공용복도 도배 및 도장 공사</p>
<p>2. 예정금액: 48,500,000원 (부가가치세 포함)</p>
<p>3. 재원: 장기수선충당금</p>
<p>4. 사업자: (주)새벽도장 (견적 2개 비교)</p>
<p>5. 사유: 입주 8년차로 복도 벽지 오염이 심하여 일반 수선이 필요함.</p>
<h3>안건 2호: 회의 의결 방법</h3>
<p>위 안건은 출석 동별 대표자 과반수 이상의 찬성으로 의결한다.</p>
<p>회의 공고는 3일 전 게시판에 게시하였으며, 공사 준비는 몇일 전부터 진행하였다.</p>
<p>관리비를 용도 외 목적으로 사용하는 것을 금지하며, 장기수선계획의 검토·조정은 별도로 하지 않았다.</p>
</div>
<div>
<h2>[붙임] 입주민 안내문</h2>
<p>입주민 여러분의 역활을 안내드립니다.</p>
<p>공사 일정은 2월 30일까지 진행 될수있으며, 자세한 사항은 행정실에 문의 바랍니다.</p>
<p>위 내용에 이의가 있으시면 공고일로부터 7일 이내에 서면으로 제출하여 주시기 바랍니다.</p>
<p>문의: 관리사무소 051-000-0000</p>
</div>
</body></html>"""

TEXT_DOC = """2026년 12월 정기 입주자대표회의 안건

제3호 안건: 장기수선충당금 집행의 건
1. 사업명: 101동~105동 공용복도 도배 및 도장 공사
2. 예정금액: 48,500,000원 (부가가치세 포함)
3. 재원: 장기수선충당금
4. 사업자: (주)새벽도장 (견적 2개 비교)
5. 사유: 입주 8년차로 복도 벽지 오염이 심하여 일반 수선이 필요함.

의결: 출석 동별 대표자 과반수 이상의 찬성으로 원안 가결함.
회의 공고는 3일 전 게시판에 올렸고, 공사 준비는 몇일 전부터 진행하였다.
입주민 여러분의 역활을 안내드립니다.

※ 참고: 2026년 장기수선계획서에는 건물 내부 복도 도배·도장 항목이 포함되어 있지 않았고, 장기수선계획의 검토·조정은 별도로 하지 않았음."""

async def make_pdf(path):
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        ctx = await b.new_context(viewport={"width": 794, "height": 1123})
        pg = await ctx.new_page()
        await pg.set_content(PDF_HTML, wait_until="load")
        await pg.pdf(path=path, format="A4", print_background=True,
                     margin={"top": "16mm", "bottom": "16mm", "left": "16mm", "right": "16mm"})
        await b.close()

async def scroll_el(page, sel, offset=68):
    await page.evaluate("""([sel, off]) => {
      const el = document.querySelector(sel); if (!el) return;
      const y = el.getBoundingClientRect().top + window.scrollY - off;
      window.scrollTo(0, Math.max(0, y));
    }""", [sel, offset])
    await page.wait_for_timeout(350)

async def main():
    issues, errors, report = [], [], {}
    pdf_path = os.path.join(tempfile.gettempdir(), "smip_meeting_test.pdf")
    await make_pdf(pdf_path)
    report["pdf_bytes"] = os.path.getsize(pdf_path)

    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                        user_agent=UA, locale="ko-KR", color_scheme="light")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        await page.goto(BASE + "?cb=preview1", wait_until="load")
        await page.wait_for_function("window.__smipLawApp && document.querySelector('#homeBody .lawgrid, #homeBody .lawcard')", timeout=15000)
        await page.wait_for_timeout(400)
        await page.locator('.dbtn[data-tab="review"]').click()
        await page.wait_for_selector("#reviewBody .rv-box")
        await page.wait_for_timeout(300)

        async def metrics(label):
            m = await page.evaluate("""() => ({sw: document.documentElement.scrollWidth, vw: window.innerWidth, bw: document.body.scrollWidth})""")
            if m["sw"] > m["vw"] + 1 or m["bw"] > m["vw"] + 1:
                issues.append("%s horizontal overflow %r" % (label, m))
            return m

        # ── 1. 깨끗한 업로드 우선 상단 ──
        clean = await page.evaluate("""() => {
          const b = document.querySelector('#reviewBody');
          const box = b.querySelector('.rv-box');
          const head = b.querySelector('.vhead p');
          const ta = b.querySelector('#reviewText');
          const wrap = b.querySelector('#rvTextWrap');
          const tog = b.querySelector('[data-review-texttoggle]');
          const tools = b.querySelector('.rv-tools');
          const fmt = b.querySelector('.rv-fmt');
          const br = box.getBoundingClientRect(), hr = head.getBoundingClientRect();
          const cs = ta ? getComputedStyle(ta) : null;
          return {
            hasVmeta: !!b.querySelector('.vmeta, .rv-samples, .rv-label, [data-sample]'),
            text: b.innerText,
            boxGap: Math.round((br.top - hr.bottom) * 10) / 10,
            taVisible: !!(ta && ta.offsetParent !== null && ta.getBoundingClientRect().height > 0),
            wrapHidden: wrap ? wrap.hidden : null,
            toggleText: tog ? tog.innerText.trim() : '',
            toggleExpanded: tog ? tog.getAttribute('aria-expanded') : null,
            toolsText: tools ? tools.innerText.replace(/\\s+/g, ' ').trim() : '',
            fmtText: fmt ? fmt.innerText.trim() : '',
            placeholder: ta ? ta.getAttribute('placeholder') : '',
            previewExists: !!b.querySelector('#rvPreview'),
            toolRects: Array.from(box.querySelectorAll('.rv-file, [data-review-clear], [data-review-run]')).map(e => {
              const r = e.getBoundingClientRect(); return {t: (e.innerText||'').trim(), w: Math.round(r.width), h: Math.round(r.height)};
            })
          };
        }""")
        report["clean_top"] = clean
        if clean["hasVmeta"]: issues.append("removed block still present")
        if "100% 브라우저 처리" in clean["text"] or "예시로 바로 해보기" in clean["text"] or "예시:" in clean["text"]:
            issues.append("removed texts still visible")
        if clean["taVisible"]: issues.append("textarea visible by default")
        if not clean["wrapHidden"]: issues.append("textarea wrap not hidden by default")
        if "파일 올리기" not in clean["toolsText"] or "지우기" not in clean["toolsText"] or "진단하기" not in clean["toolsText"]:
            issues.append("action row broken: %r" % clean["toolsText"])
        if ".hwp · .hwpx · .pdf · .txt · .md · .csv" not in clean["fmtText"]: issues.append("fmt caption missing: %r" % clean["fmtText"])
        if "텍스트 직접 입력" not in clean["toggleText"]: issues.append("toggle missing: %r" % clean["toggleText"])
        if "회의 공고문·안건·회의록·카톡 공지를 여기에 붙여넣으세요." not in clean["placeholder"]: issues.append("placeholder changed: %r" % clean["placeholder"])
        if clean["previewExists"]: issues.append("empty preview card should not show before upload")
        if not (8 <= clean["boxGap"] <= 24): issues.append("gap head->box odd: %r" % clean["boxGap"])
        for tr in clean["toolRects"]:
            if tr["h"] < 44: issues.append("tool touch target < 44: %r" % tr)
        ov_clean = await metrics("clean")
        report["overflow_clean"] = ov_clean
        await page.screenshot(path=os.path.join(VERIFY, "preview-1-clean-top-light.png"))
        await page.screenshot(path=os.path.join(VERIFY, "clean-1-review-light.png"))

        # ── 다크 상단 ──
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(450)
        report["theme_dark"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        if report["theme_dark"] != "dark": issues.append("dark toggle failed")
        await metrics("clean dark")
        await page.screenshot(path=os.path.join(VERIFY, "clean-2-review-dark.png"))
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(450)

        # ── 2. 텍스트 직접 입력 토글 + A4 시트 미리보기 ──
        await page.locator("[data-review-texttoggle]").click()
        await page.wait_for_timeout(300)
        ta_vis = await page.evaluate("(() => { const t = document.getElementById('reviewText'); return !!(t && t.offsetParent !== null && t.getBoundingClientRect().height > 100); })()")
        report["textarea_after_toggle"] = ta_vis
        if not ta_vis: issues.append("textarea did not open from toggle")
        await page.locator("#reviewText").fill(TEXT_DOC)
        await page.locator("[data-review-run]").click()
        await page.wait_for_selector("#rvPreview .pv-sheet", timeout=8000)
        await page.wait_for_timeout(350)
        sheet = await page.evaluate("""() => {
          const pv = document.querySelector('#rvPreview');
          const sheet = pv.querySelector('.pv-sheet');
          const cs = sheet ? getComputedStyle(sheet) : null;
          const marks = Array.from(pv.querySelectorAll('mark.pv-hl'));
          return {
            note: (pv.querySelector('.pvp-note')||{}).innerText || '',
            badge: (pv.querySelector('.pvp-badge')||{}).innerText || '',
            marks: marks.length,
            markTexts: marks.slice(0, 8).map(m => m.textContent.slice(0, 40)),
            sheetBg: cs ? cs.backgroundColor : '', sheetColor: cs ? cs.color : '',
            sheetW: sheet ? Math.round(sheet.getBoundingClientRect().width) : 0,
            sheetH: sheet ? Math.round(sheet.getBoundingClientRect().height) : 0,
            markBg: marks[0] ? getComputedStyle(marks[0]).backgroundColor : '',
            pills: Array.from(pv.querySelectorAll('.pvp-pill')).map(x => x.innerText.trim()),
            hint: (pv.querySelector('.pvp-zoomhint')||{}).innerText || '',
            noteH: Math.round((pv.querySelector('.pvp-note') ? pv.querySelector('.pvp-note').getBoundingClientRect().height : 99) * 10) / 10
          };
        }""")
        report["sheet_preview"] = sheet
        if "A4 문서로 표시" not in sheet["note"] or "PDF는 원본 페이지 그대로" not in sheet["note"]: issues.append("sheet note missing: %r" % sheet["note"])
        if sheet.get("noteH", 99) > 22: issues.append("sheet note wrapped to 2+ lines: %r" % sheet.get("noteH"))
        if sheet["marks"] < 2: issues.append("sheet yellow marks too few: %r" % sheet["marks"])
        if sheet["sheetBg"] != "rgb(255, 255, 255)": issues.append("sheet not white paper: %r" % sheet["sheetBg"])
        if sheet["sheetW"] < 280: issues.append("sheet too narrow: %r" % sheet["sheetW"])
        if "rgba(255, 224, 51" not in sheet["markBg"]: issues.append("mark not yellow: %r" % sheet["markBg"])
        await metrics("sheet")
        await scroll_el(page, "#rvPreview")
        await page.screenshot(path=os.path.join(VERIFY, "preview-2-highlight-sheet-light.png"))

        # ── 5. 조항별 상세 진단: 요약 전체 펼침 ──
        await page.wait_for_selector(".rv-find", timeout=5000)
        target_idx = await page.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.rv-find'));
          const i = cards.findIndex(c => (c.querySelector('.rvf-title')||{}).textContent === '장기수선충당금 용도 외 사용 금지');
          return i;
        }""")
        report["target_finding_idx"] = target_idx
        if target_idx < 0: issues.append("target finding card not found")
        else:
            card = page.locator('.rv-find[data-find="%d"]' % target_idx)
            collapsed = await card.evaluate("""(c) => {
              const tx = c.querySelector('.rvf-sum-tx');
              const hint = c.querySelector('.rvf-sum-hint');
              return { open: c.classList.contains('open'), sh: tx.scrollHeight, ch: tx.clientHeight,
                       hintVisible: hint ? getComputedStyle(hint).display !== 'none' : false };
            }""")
            report["summary_collapsed"] = collapsed
            if collapsed["open"]: issues.append("finding card open by default?")
            if not (collapsed["sh"] > collapsed["ch"] + 2): issues.append("summary not clamped when collapsed: %r" % collapsed)
            if not collapsed["hintVisible"]: issues.append("summary expand hint missing")
            await scroll_el(page, '.rv-find[data-find="%d"]' % target_idx, 60)
            # 누르는 곳: 말줄임된 요약 문단 자체
            await card.locator(".rvf-sum").click()
            await page.wait_for_timeout(420)
            expanded = await card.evaluate("""(c) => {
              const tx = c.querySelector('.rvf-sum-tx');
              const more = c.querySelector('.rvf-more');
              const fold = c.querySelector('.rvf-fold');
              const fin = c.querySelector('.rvf-fold-in');
              const cs = getComputedStyle(tx);
              const txt = tx.textContent;
              const prowH = Array.from(c.querySelectorAll('.prow-h')).map(x => x.textContent);
              return { open: c.classList.contains('open'), len: txt.length, tail: txt.slice(-30),
                hasEllipsis: /…|\\.\\.\\.$/.test(txt.trim()), display: cs.display, webkitClamp: cs.webkitLineClamp,
                sh: tx.scrollHeight, ch: tx.clientHeight, moreText: more.innerText.trim(),
                moreExpanded: more.getAttribute('aria-expanded'),
                foldH: Math.round(fold.getBoundingClientRect().height), finScroll: fin.scrollHeight, finClient: fin.clientHeight,
                prowLens: prowH.map(x => x.length), prowEll: prowH.some(x => x.slice(-1) === '…'),
                hintDisp: c.querySelector('.rvf-sum-hint') ? getComputedStyle(c.querySelector('.rvf-sum-hint')).display : 'none' };
            }""")
            report["summary_expanded"] = expanded
            data_sum = await page.evaluate("""async () => {
              const res = await fetch('data/smip-law.json'); const d = await res.json();
              const c = (d.checks||[]).find(x => x.id === 'chk-longterm-fund-use');
              return c ? c.summary : '';
            }""")
            report["data_summary_len"] = len(data_sum)
            if not expanded["open"]: issues.append("card did not open from summary tap")
            if expanded["len"] != len(data_sum): issues.append("expanded summary length %d != data %d" % (expanded["len"], len(data_sum)))
            if expanded["tail"] != data_sum[-30:]: issues.append("expanded summary tail mismatch: %r" % expanded["tail"])
            if expanded["hasEllipsis"]: issues.append("expanded summary still has ellipsis")
            if expanded["display"] == "-webkit-box": issues.append("expanded summary still line-clamped")
            if expanded["sh"] > expanded["ch"] + 2: issues.append("expanded summary clipped vertically")
            if "접기" not in expanded["moreText"]: issues.append("more button label not 접기: %r" % expanded["moreText"])
            if expanded["foldH"] < 100: issues.append("fold not expanded: %r" % expanded["foldH"])
            if expanded["prowEll"]: issues.append("precedent preview still ellipsized in expanded fold")
            await page.wait_for_timeout(250)
            await page.screenshot(path=os.path.join(VERIFY, "preview-4-full-summary-expanded.png"))
            await page.screenshot(path=os.path.join(VERIFY, "clean-3-full-summary-expanded.png"))
            # 더보기 버튼으로 닫고 다시 열기
            await card.locator(".rvf-more").click(); await page.wait_for_timeout(350)
            if await card.evaluate("c => c.classList.contains('open')"): issues.append("card did not close from more button")
            await card.locator(".rvf-more").click(); await page.wait_for_timeout(350)
            if not await card.evaluate("c => c.classList.contains('open')"): issues.append("card did not reopen from more button")

        # ── 3. PDF 업로드 → 페이지 canvas + 노란 오버레이 ──
        await page.evaluate("window.scrollTo(0, 0)")
        await page.locator("#reviewFile").set_input_files(pdf_path)
        await page.wait_for_selector("#rvPreview .pv-page canvas", timeout=20000)
        try:
            await page.wait_for_function("""() => {
              const c = document.getElementById('pvCanvas');
              return !!(c && c.width > 800 && c.height > 1000);
            }""", timeout=20000)
        except Exception as e:
            issues.append("pdf canvas did not render: %s" % e)
        await page.wait_for_timeout(900)
        pdfinfo = await page.evaluate("""() => {
          const pv = document.querySelector('#rvPreview');
          const c = document.getElementById('pvCanvas');
          const rects = Array.from(pv.querySelectorAll('.pv-hl-rect'));
          const csm = rects[0] ? getComputedStyle(rects[0]) : null;
          let painted = false;
          try {
            const ctx = c.getContext('2d'); const d = ctx.getImageData(Math.floor(c.width/2), Math.floor(c.height/2), 40, 40).data;
            for (let i = 0; i < d.length; i += 4) { if (d[i] < 245 || d[i+1] < 245 || d[i+2] < 245) { painted = true; break; } }
          } catch (e) {}
          return {
            badge: (pv.querySelector('.pvp-badge')||{}).innerText || '',
            note: (pv.querySelector('.pvp-note')||{}).innerText || '',
            rects: rects.length,
            firstRect: rects[0] ? rects[0].getAttribute('style') : '',
            rectBg: csm ? csm.backgroundColor : '',
            canvasW: c ? c.width : 0, canvasH: c ? c.height : 0, painted: painted,
            pages: (pv.querySelector('.pvp-pnum')||{}).innerText || '',
            pills: Array.from(pv.querySelectorAll('.pvp-pill')).map(x => x.innerText.trim()),
            prevText: (pv.querySelector('.pvp-prev')||{}).innerText || '',
            stageLabel: (pv.querySelector('.pv-stage')||{}).getAttribute('aria-label') || ''
          };
        }""")
        report["pdf_preview"] = pdfinfo
        if pdfinfo["rects"] < 1: issues.append("pdf highlight rects missing")
        if "rgba(255, 224, 51" not in pdfinfo["rectBg"]: issues.append("pdf highlight rect color wrong: %r" % pdfinfo["rectBg"])
        if pdfinfo["canvasW"] < 800 or not pdfinfo["painted"]: issues.append("pdf canvas not painted: %r" % pdfinfo)
        if "PDF는 원본 페이지 이미지 그대로" in pdfinfo["note"]: issues.append("pdf should not show sheet note")
        if pdfinfo["pages"].strip() != "1 / 2": issues.append("pdf page count text: %r" % pdfinfo["pages"])
        if not pdfinfo["pills"]: issues.append("pdf issue page pills missing")
        await metrics("pdf preview")
        await scroll_el(page, "#rvPreview")
        await page.screenshot(path=os.path.join(VERIFY, "preview-5-pdf-highlight.png"))

        # ── 4. 탭 → 줌 뷰어 ──
        await page.locator(".pv-stage").click()
        await page.wait_for_selector("#pvModal:not([hidden]) .pv-modal-bar", timeout=5000)
        await page.wait_for_timeout(800)
        zoom0 = await page.evaluate("""() => {
          const m = document.getElementById('pvModal');
          const btn = m.querySelector('[data-pv-zoom="1"]');
          const close = m.querySelector('[data-pv-close]');
          const br = btn.getBoundingClientRect(), cr = close.getBoundingClientRect();
          const cv = document.getElementById('pvCanvasM');
          return { count: m.querySelector('.pv-mcount').innerText.trim(), badge: m.querySelector('.pv-mbadge').innerText.trim(),
                   zval: m.querySelector('.pv-zval').innerText.trim(),
                   zoomBtn: {w: Math.round(br.width), h: Math.round(br.height)}, closeBtn: {w: Math.round(cr.width), h: Math.round(cr.height)},
                   modalW: Math.round(m.getBoundingClientRect().width), vh: window.innerHeight,
                   canvas: !!(cv && cv.width > 800), arrows: m.querySelectorAll('.pv-abtn').length,
                   rects: m.querySelectorAll('.pv-hl-rect').length };
        }""")
        report["viewer_open"] = zoom0
        if zoom0["count"] != "1 / 2": issues.append("viewer count wrong: %r" % zoom0["count"])
        if zoom0["zval"] != "100%": issues.append("viewer default zoom: %r" % zoom0["zval"])
        if zoom0["zoomBtn"]["h"] < 44 or zoom0["closeBtn"]["h"] < 44: issues.append("viewer buttons <44: %r" % zoom0)
        if not zoom0["canvas"]: issues.append("viewer canvas not rendered")
        if zoom0["arrows"] < 2: issues.append("viewer prev/next missing")
        # + 두 번 → 200%
        await page.locator('#pvModal [data-pv-zoom="1"]').click(); await page.wait_for_timeout(250)
        await page.locator('#pvModal [data-pv-zoom="1"]').click(); await page.wait_for_timeout(400)
        zoomed = await page.evaluate("""() => {
          const m = document.getElementById('pvModal');
          const inner = document.getElementById('pvModalInner');
          const stage = document.getElementById('pvModalStage');
          const scroll = document.getElementById('pvModalScroll');
          const rect = m.querySelector('.pv-hl-rect');
          const page = m.querySelector('.pv-page');
          const ir = inner.getBoundingClientRect(), rr = rect ? rect.getBoundingClientRect() : null, pr = page.getBoundingClientRect();
          // 하이라이트 사각형이 페이지 안에 정확히 비례 위치하는지(확대 후) 확인
          const rel = rr ? { l: (rr.left - pr.left) / pr.width, t: (rr.top - pr.top) / pr.height, w: rr.width / pr.width, h: rr.height / pr.height } : null;
          // 하이라이트 위치로 스크롤
          if (rect) { const rr2 = rect.getBoundingClientRect(); const y = rr2.top + scroll.scrollTop - scroll.clientHeight * 0.38; scroll.scrollTop = Math.max(0, y); scroll.scrollLeft = Math.max(0, rr2.left + scroll.scrollLeft - scroll.clientWidth / 2 + rr2.width / 2); }
          return { zval: m.querySelector('.pv-zval').innerText.trim(), stageW: Math.round(stage.getBoundingClientRect().width),
                   innerW: Math.round(ir.width), scrollW: scroll.scrollWidth, clientW: scroll.clientWidth, rel: rel,
                   transform: getComputedStyle(inner).transform };
        }""")
        report["viewer_zoomed"] = zoomed
        if zoomed["zval"] != "200%": issues.append("zoom not 200%%: %r" % zoomed["zval"])
        if zoomed["scrollW"] <= zoomed["clientW"] + 20: issues.append("zoomed view not scrollable wider: %r" % zoomed)
        rel = zoomed.get("rel") or {}
        style0 = pdfinfo["firstRect"]
        import re as _re
        mm = _re.search(r"left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%", style0)
        if mm and rel:
            exp = [float(mm.group(i)) / 100 for i in (1, 2, 3, 4)]
            got = [rel["l"], rel["t"], rel["w"], rel["h"]]
            if max(abs(a - b) for a, b in zip(exp, got)) > 0.02:
                issues.append("overlay misaligned at 200%%: style=%r got=%r" % (exp, got))
        await page.wait_for_timeout(350)
        await page.screenshot(path=os.path.join(VERIFY, "preview-3-zoom-lightbox.png"))
        await page.screenshot(path=os.path.join(VERIFY, "preview-6-pdf-zoom.png"))
        # 다음 쪽 이동
        await page.locator('#pvModal [data-pv-nav="1"]').click(); await page.wait_for_timeout(700)
        c2 = await page.evaluate("(() => { const m = document.getElementById('pvModal'); return {count: m.querySelector('.pv-mcount').innerText.trim(), badge: m.querySelector('.pv-mbadge').innerText.trim(), rects: m.querySelectorAll('.pv-hl-rect').length, zval: m.querySelector('.pv-zval').innerText.trim()}; })()")
        report["viewer_page2"] = c2
        if c2["count"] != "2 / 2": issues.append("viewer page2 nav failed: %r" % c2)
        # Escape로 닫기
        await page.keyboard.press("Escape"); await page.wait_for_timeout(250)
        if not await page.evaluate("document.getElementById('pvModal').hidden"): issues.append("viewer did not close on Escape")

        # ── 6. 다크 모드에서 문서 시트/오버레이 확인 ──
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(450)
        darkinfo = await page.evaluate("""() => {
          const pv = document.querySelector('#rvPreview');
          const rect = pv.querySelector('.pv-hl-rect');
          return { theme: document.documentElement.getAttribute('data-theme'),
                   rectBg: rect ? getComputedStyle(rect).backgroundColor : '',
                   stageBg: getComputedStyle(pv.querySelector('.pv-stage')).backgroundColor };
        }""")
        report["dark_pdf_preview"] = darkinfo
        if darkinfo["theme"] != "dark": issues.append("dark toggle 2 failed")
        if "rgba(255, 224, 51" not in darkinfo["rectBg"]: issues.append("dark overlay color wrong: %r" % darkinfo["rectBg"])
        await metrics("dark pdf preview")
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(350)

        # ── 360×800 가로 넘침 확인 ──
        await page.set_viewport_size({"width": 360, "height": 800})
        await page.wait_for_timeout(400)
        await metrics("360 pdf preview")
        await page.evaluate("window.scrollTo(0, 0)"); await page.wait_for_timeout(200)
        await metrics("360 top")
        await page.set_viewport_size({"width": 390, "height": 844})

        # ── 지우기 동작 ──
        await page.locator("[data-review-clear]").click(); await page.wait_for_timeout(350)
        cleared = await page.evaluate("""() => ({prev: !!document.querySelector('#rvPreview'), text: (document.getElementById('reviewText')||{}).value||'', note: !!document.querySelector('.rv-note'), sum: !!document.querySelector('.rv-sumcard')})""")
        report["after_clear"] = cleared
        if cleared["prev"] or cleared["sum"] or cleared["note"] or cleared["text"]: issues.append("clear did not reset: %r" % cleared)

        report["pageerrors"] = errors
        report["issues"] = issues
        await browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=1))
    with open(os.path.join(VERIFY, "preview_check_%s.json" % MODE), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("ISSUES:", len(issues), "PAGEERRORS:", len(errors))
    for x in issues: print(" -", x)
    for x in errors: print(" !", x)
    sys.exit(1 if (issues or errors) else 0)

asyncio.run(main())
