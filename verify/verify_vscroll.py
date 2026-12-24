# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — 회의 검토 원문 미리보기 '세로 연속 스크롤 + 노란 하이라이트 바로 이동' 검증
사용: python3 verify/verify_vscroll.py [local|live]
검증(390×844, 라이트·다크, 360×800):
  1) 2쪽 PDF 업로드 → 쪽이 위아래로 쌓이고(1쪽 위 → 2쪽 아래), 좌우 넘김 버튼·화살표 없음,
     미리보기 상자는 max-height 70vh 세로 스크롤, 노란 하이라이트 rect에 data-jump-kind/id
  2) '2쪽' pill → 미리보기 컨테이너가 세로로 부드럽게 스크롤, 현재 쪽 표시 갱신
  3) 인라인 미리보기의 노란 하이라이트를 누르면 → 줌 뷰어가 열리지 않고
     조항별 상세 진단 카드가 자동 펼침(요약 전문·4단 법리·조문 칩) + 포커스 링 펄스 + 화면 이동
  4) 노란 종이(비하이라이트) 영역/‘눌러서 크게 보기’ → 줌 뷰어(세로 연속 쪽), 스크롤에 따라 쪽 표시 갱신,
     확대/축소(+ − 100%) 정상·오버레이 정렬, 뷰어 안 하이라이트 탭 → 뷰어 닫고 해당 카드로 이동
  5) 텍스트 문서: 맞춤법(proof) 하이라이트를 필터가 가린 상태에서 눌러도 → 필터 '전체' 복귀 +
     해당 점검 행으로 이동 + 펄스, finding mark는 카드 자동 펼침
  6) 198쪽급 .hwp(로컬 첨부만 사용, 저장소 커밋 안 함): 20쪽 초과 → '전체 N쪽 보기' 바,
     보이는 쪽만 렌더(지연 렌더), 빠른 업로드, 끝까지 스크롤·전체 펼침에도 오류 0
  7) 다크 모드·360×800 가로 넘침 0, pageerror 0
증빙: verify/vscroll-1-pdf-vertical-light.png, vscroll-2-highlight-jumped-card.png,
      vscroll-3-zoom-vertical.png, vscroll-4-hwp-long-light.png,
      vscroll-5-pdf-vertical-dark.png, vscroll_check_{mode}.json
"""
import asyncio, os, sys, json, threading, functools, tempfile, time
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/libs/root/usr/lib/x86_64-linux-gnu:/workspace/libs/usr/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
ROOT = "/workspace/seomyeon-ipark-law"
VERIFY = os.path.join(ROOT, "verify")
HWP_PATH = "/workspace/attachments/2026-12-24/서면아이파크 관리규약(26.05.01.)-5eafcebc21f04c5c813a9ec06d5e2a50.hwp"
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

async def main():
    issues, errors, report = [], [], {}
    pdf_path = os.path.join(tempfile.gettempdir(), "smip_vscroll_test.pdf")
    await make_pdf(pdf_path)
    report["pdf_bytes"] = os.path.getsize(pdf_path)

    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                        user_agent=UA, locale="ko-KR", color_scheme="light")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        async def overflow(label):
            m = await page.evaluate("() => ({sw: document.documentElement.scrollWidth, vw: window.innerWidth, bw: document.body.scrollWidth})")
            if m["sw"] > m["vw"] + 1 or m["bw"] > m["vw"] + 1:
                issues.append("%s horizontal overflow %r" % (label, m))
            return m

        async def toast_gone():
            try:
                await page.wait_for_function("() => { const t = document.getElementById('toast'); return !t || t.hidden; }", timeout=5000)
            except Exception:
                pass
            await page.wait_for_timeout(120)

        async def scroll_window(sel, offset=64):
            await page.evaluate("""([sel, off]) => { const el = document.querySelector(sel); if (!el) return;
              window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - off)); }""", [sel, offset])
            await page.wait_for_timeout(300)

        await page.goto(BASE + "?tab=review&cb=vscroll%s" % ("" if MODE == "local" else "live"), wait_until="load")
        await page.wait_for_function("window.__smipLawApp && document.querySelector('#reviewBody .rv-box')", timeout=20000)
        await page.wait_for_timeout(400)
        report["version"] = await page.evaluate("""async () => { try { const sw = await (await fetch('sw.js', {cache:'no-store'})).text(); const m = sw.match(/VERSION = '([^']+)'/); return m ? m[1] : ''; } catch (e) { return ''; } }""")
        report["css_href"] = await page.evaluate("() => (document.querySelector('link[rel=stylesheet][href*=\"app.css\"]')||{}).getAttribute ? document.querySelector('link[rel=stylesheet][href*=\"app.css\"]').getAttribute('href') : ''")
        report["js_src"] = await page.evaluate("() => (document.querySelector('script[src*=\"app.js\"]')||{}).getAttribute ? document.querySelector('script[src*=\"app.js\"]').getAttribute('src') : ''")
        if MODE == "live" and report["version"] != "smip-v1-108": issues.append("live sw version not 108: %r" % report["version"])

        # ── 1. PDF 업로드 → 세로 연속 쪽 ──
        await page.locator("#reviewFile").set_input_files(pdf_path)
        await page.wait_for_selector("#rvPreview .pv-pgwrap", timeout=30000)
        try:
            await page.wait_for_function("""() => {
              const cs = Array.from(document.querySelectorAll('#rvPreview canvas'));
              return cs.length >= 2 && cs[0].width > 800 && cs[1].width > 800;
            }""", timeout=25000)
        except Exception as e:
            issues.append("pdf canvases not both rendered: %s" % e)
        await page.wait_for_timeout(900)
        p1 = await page.evaluate("""() => {
          const pv = document.querySelector('#rvPreview');
          const sc = document.getElementById('pvScroll');
          const wraps = Array.from(pv.querySelectorAll('.pv-pgwrap'));
          const r1 = wraps[0].getBoundingClientRect(), r2 = wraps[1].getBoundingClientRect();
          const cs = getComputedStyle(sc);
          const c1 = wraps[0].querySelector('canvas');
          const paintFn = (c) => { try { const ctx = c.getContext('2d'); const img = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < img.length; i += 4 * 53) { if (img[i] < 235 || img[i+1] < 235 || img[i+2] < 235) return true; } return false; } catch (e) { return false; } };
          const painted = paintFn(c1);
          const rects = Array.from(pv.querySelectorAll('.pv-hl-rect'));
          return {
            pages: wraps.length,
            labels: wraps.map(w => (w.querySelector('.pv-pglabel')||{}).innerText.trim()),
            r1top: Math.round(r1.top), r1bottom: Math.round(r1.bottom), r2top: Math.round(r2.top),
            maxH: cs.maxHeight, overflowY: cs.overflowY, clientH: sc.clientHeight, scrollH: sc.scrollHeight, vh: window.innerHeight,
            canvases: Array.from(pv.querySelectorAll('canvas')).map(c => ({w: c.width, h: c.height})),
            painted: painted,
            rects: rects.length,
            rectKinds: rects.map(x => x.getAttribute('data-jump-kind') + ':' + x.getAttribute('data-jump-id')),
            rectCursor: rects[0] ? getComputedStyle(rects[0]).cursor : '',
            rectBg: rects[0] ? getComputedStyle(rects[0]).backgroundColor : '',
            navBtns: pv.querySelectorAll('.pvp-nav, [data-pv-step], .pvp-pager').length,
            pills: Array.from(pv.querySelectorAll('.pvp-pill')).map(x => x.innerText.replace(/\\s+/g, ' ').trim()),
            badge: (pv.querySelector('.pvp-badge')||{}).innerText.trim(),
            tip: (pv.querySelector('.pvp-tip')||{}).innerText.trim(),
            cur: (pv.querySelector('.pvp-cur')||{}).innerText.trim(),
            zoomHintTag: (pv.querySelector('.pvp-zoomhint')||{}).tagName,
            stageOpen: wraps[0].querySelector('.pv-stage').getAttribute('data-pv-open'),
            scrollTop: sc.scrollTop
          };
        }""")
        report["pdf_vertical"] = p1
        if p1["pages"] != 2: issues.append("pdf preview pages != 2: %r" % p1["pages"])
        if not (p1["r2top"] >= p1["r1bottom"] - 1): issues.append("page 2 not below page 1: %r" % p1)
        if p1["navBtns"] != 0: issues.append("left/right paging still present: %r" % p1["navBtns"])
        if p1["overflowY"] != "auto": issues.append("pv scroll overflowY not auto: %r" % p1["overflowY"])
        if p1["scrollH"] <= p1["clientH"] + 4: issues.append("pv scroll not scrollable: %r..%r" % (p1["scrollH"], p1["clientH"]))
        if p1["clientH"] > p1["vh"] * 0.72 + 4: issues.append("pv scroll taller than 70vh: %r vs %r" % (p1["clientH"], p1["vh"]))
        if not p1["painted"]: issues.append("page1 canvas not painted")
        if p1["rects"] < 2: issues.append("pdf highlights too few: %r" % p1["rects"])
        if not any(k.startswith("finding:") for k in p1["rectKinds"]): issues.append("no finding-linked rect: %r" % p1["rectKinds"])
        if p1["rectCursor"] != "pointer": issues.append("highlight rect cursor not pointer: %r" % p1["rectCursor"])
        if "rgba(255, 224, 51" not in p1["rectBg"]: issues.append("rect not yellow: %r" % p1["rectBg"])
        if len(p1["pills"]) != 2 or "1쪽" not in p1["pills"][0] or "2쪽" not in p1["pills"][1]: issues.append("pills wrong: %r" % p1["pills"])
        if "2쪽" not in p1["labels"][1]: issues.append("page2 label wrong: %r" % p1["labels"])
        if p1["zoomHintTag"] != "BUTTON": issues.append("zoom hint not a button: %r" % p1["zoomHintTag"])
        await overflow("pdf vertical")
        await toast_gone()
        await scroll_window("#rvPreview", 60)
        await page.screenshot(path=os.path.join(VERIFY, "vscroll-1-pdf-vertical-light.png"))

        # ── 2. '2쪽' pill → 세로 스크롤 ──
        await page.locator('#rvPreview .pvp-pill[data-pv-page="1"]').click()
        await page.wait_for_timeout(950)
        p2 = await page.evaluate("""() => {
          const sc = document.getElementById('pvScroll');
          const w2 = document.getElementById('pvPg-1');
          const r = w2.getBoundingClientRect(), sr = sc.getBoundingClientRect();
          return { scrollTop: Math.round(sc.scrollTop), maxScroll: Math.round(sc.scrollHeight - sc.clientHeight), clientH: sc.clientHeight,
                   page2TopRel: Math.round(r.top - sr.top), cur: (document.querySelector('.pvp-cur')||{}).innerText.trim(),
                   on: Array.from(document.querySelectorAll('.pvp-pill.on')).map(x => x.getAttribute('data-pv-page')) };
        }""")
        report["pill_scroll"] = p2
        if p2["scrollTop"] <= 0: issues.append("pill click did not scroll vertically: %r" % p2)
        # 2쪽이 마지막 쪽이라 끝까지 스크롤했을 때 위로 정렬되거나(여지 있으면) / 끝에 닿아도 화면 안에 충분히 보여야 한다
        if not (-12 <= p2["page2TopRel"] <= p2["clientH"] * 0.45): issues.append("page2 not brought into view by pill: %r" % p2)
        if p2["page2TopRel"] > 24 and abs(p2["scrollTop"] - p2["maxScroll"]) > 3: issues.append("pill scroll stopped early: %r" % p2)
        if p2["on"] != ["1"]: issues.append("active pill wrong after scroll: %r" % p2["on"])
        if "2쪽" not in p2["cur"]: issues.append("current page text not updated: %r" % p2["cur"])
        # 1쪽으로 돌아가기
        await page.locator('#rvPreview .pvp-pill[data-pv-page="0"]').click()
        await page.wait_for_timeout(950)
        back0 = await page.evaluate("() => Math.round(document.getElementById('pvScroll').scrollTop)")
        report["pill_back_top"] = back0
        if back0 > 14: issues.append("pill 1 did not scroll back to top: %r" % back0)

        # ── 3. 인라인 하이라이트(finding) 탭 → 카드 자동 펼침 + 펄스 ──
        tgt = await page.evaluate("""() => {
          const r = document.querySelector('#rvPreview .pv-hl-rect[data-jump-kind="finding"]');
          return r ? { kind: r.getAttribute('data-jump-kind'), id: r.getAttribute('data-jump-id') } : null;
        }""")
        report["jump_target"] = tgt
        if not tgt: issues.append("no finding rect to tap")
        else:
            card_idx = tgt["id"]
            before = await page.evaluate("() => ({y: Math.round(window.scrollY), modal: !document.getElementById('pvModal').hidden})")
            await page.locator('#rvPreview .pv-hl-rect[data-jump-kind="finding"][data-jump-id="%s"]' % card_idx).first.click()
            await page.wait_for_timeout(900)
            j1 = await page.evaluate("""(idx) => {
              const card = document.querySelector('.rv-find[data-find="' + idx + '"]');
              const m = document.getElementById('pvModal');
              if (!card) return { missing: true };
              const tx = card.querySelector('.rvf-sum-tx');
              const fold = card.querySelector('.rvf-fold');
              const fin = card.querySelector('.rvf-fold-in');
              const chips = Array.from(card.querySelectorAll('.rvf-chips .refchip')).map(c => c.innerText.trim());
              const cr = card.getBoundingClientRect();
              return { modalHidden: m.hidden, open: card.classList.contains('open'),
                       pulse: card.classList.contains('jump-focus'),
                       sumDisplay: getComputedStyle(tx).display, clamp: getComputedStyle(tx).webkitLineClamp,
                       sumSh: tx.scrollHeight, sumCh: tx.clientHeight, sumLen: tx.textContent.length,
                       foldH: Math.round(fold.getBoundingClientRect().height), finVis: getComputedStyle(fin).visibility, finH: fin.scrollHeight,
                       chips: chips, chipLinks: Array.from(card.querySelectorAll('.rvf-chips .refchip')).map(c => c.getAttribute('data-doc')),
                       cardTop: Math.round(cr.top), cardH: Math.round(cr.height),
                       y: Math.round(window.scrollY),
                       moreText: card.querySelector('.rvf-more').innerText.trim() };
            }""", card_idx)
            j1["beforeY"] = before["y"]
            j1["modalWasHidden"] = not before["modal"]
            report["jump_finding"] = j1
            if not j1.get("modalHidden"): issues.append("zoom viewer opened instead of jumping")
            if not j1.get("open"): issues.append("finding card not auto-expanded")
            if j1.get("clamp") not in ("none", None) and j1.get("sumDisplay") == "-webkit-box": issues.append("summary still clamped: %r" % j1)
            if j1.get("sumSh", 0) > j1.get("sumCh", 0) + 2: issues.append("summary clipped after expand: %r" % j1)
            if j1.get("foldH", 0) < 120: issues.append("legal fold not open: %r" % j1.get("foldH"))
            if j1.get("finVis") != "visible": issues.append("fold inner hidden: %r" % j1.get("finVis"))
            if not j1.get("chips") or not any(("관리규약" in c or "관리법" in c or "시행령" in c or "준칙" in c or "지침" in c) for c in j1["chips"]):
                issues.append("law chips missing: %r" % j1.get("chips"))
            if "접기" not in j1.get("moreText", ""): issues.append("more button label not updated: %r" % j1.get("moreText"))
            if not j1.get("pulse"): issues.append("focus pulse not visible at 0.9s: %r" % j1.get("pulse"))
            if j1["y"] <= j1["beforeY"]: issues.append("window did not scroll to card: %r -> %r" % (j1["beforeY"], j1["y"]))
            if not (20 <= j1["cardTop"] <= 300): issues.append("card not in view after jump: top=%r" % j1["cardTop"])
            await page.screenshot(path=os.path.join(VERIFY, "vscroll-2-highlight-jumped-card.png"))
            # 펄스는 2.1초 뒤 사라짐
            await page.wait_for_timeout(1900)
            pulse_after = await page.evaluate("(idx) => document.querySelector('.rv-find[data-find=\"' + idx + '\"]').classList.contains('jump-focus')", card_idx)
            report["pulse_cleared_after"] = (not pulse_after)
            if pulse_after: issues.append("pulse did not fade")

        # ── 4. 줌 뷰어: 비하이라이트 종이 탭(좌표)으로 열기 ──
        await scroll_window("#rvPreview", 60)
        # 종이에서 하이라이트가 아닌 지점 찾기
        pt = await page.evaluate("""() => {
          const st = document.querySelector('#pvPg-0 .pv-stage');
          const r = st.getBoundingClientRect();
          const xs = [0.5, 0.2, 0.8, 0.35, 0.65];
          const ys = [0.06, 0.12, 0.18, 0.24, 0.3, 0.5, 0.75, 0.9];
          for (const fy of ys) for (const fx of xs) {
            const x = r.left + r.width * fx, y = r.top + r.height * fy;
            if (y < 70 || y > window.innerHeight - 80) continue;
            const el = document.elementFromPoint(x, y);
            if (el && el.closest('.pv-stage') === st && !el.closest('[data-jump-kind]')) return { x: Math.round(x), y: Math.round(y), hit: el.className || el.tagName };
          }
          return null;
        }""")
        report["paper_point"] = pt
        if not pt:
            await page.locator("#rvPreview .pvp-zoomhint").click()
        else:
            await page.mouse.click(pt["x"], pt["y"])
        await page.wait_for_selector("#pvModal:not([hidden]) .pv-modal-bar", timeout=5000)
        try:
            await page.wait_for_function("""() => { const c = document.querySelector('#pvMPg-0 canvas'); return c && c.width > 800; }""", timeout=15000)
        except Exception as e:
            issues.append("modal page1 canvas not rendered: %s" % e)
        await page.wait_for_timeout(700)
        v1 = await page.evaluate("""() => {
          const m = document.getElementById('pvModal');
          const sc = document.getElementById('pvModalScroll');
          const flow = document.getElementById('pvModalFlow');
          const wraps = Array.from(m.querySelectorAll('.pv-pgwrap'));
          const r1 = wraps[0].getBoundingClientRect(), r2 = wraps[1] ? wraps[1].getBoundingClientRect() : null;
          const c = m.querySelector('#pvMPg-0 canvas');
          const paintFn = (c) => { try { const ctx = c.getContext('2d'); const img = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < img.length; i += 4 * 53) { if (img[i] < 235 || img[i+1] < 235 || img[i+2] < 235) return true; } return false; } catch (e) { return false; } };
          const painted = paintFn(c);
          const rects = Array.from(m.querySelectorAll('.pv-hl-rect'));
          return { hidden: m.hidden, count: m.querySelector('.pv-mcount').innerText.trim(), badge: m.querySelector('.pv-mbadge').innerText.trim(),
                   zval: m.querySelector('.pv-zval').innerText.trim(), wraps: wraps.length,
                   r1: {t: Math.round(r1.top), b: Math.round(r1.bottom)}, r2: r2 ? {t: Math.round(r2.top)} : null,
                   flowW: Math.round(flow.getBoundingClientRect().width), scrollW: sc.scrollWidth, clientW: sc.clientWidth,
                   scrollH: sc.scrollHeight, clientH: sc.clientHeight, scrollTop: Math.round(sc.scrollTop),
                   painted: painted, rects: rects.length, rectKinds: rects.map(x => x.getAttribute('data-jump-kind')),
                   labels: wraps.map(w => (w.querySelector('.pv-pglabel')||{}).innerText.replace(/\\s+/g, ' ').trim()),
                   arrows: m.querySelectorAll('.pv-abtn, [data-pv-nav]').length,
                   zoomBtn: (() => { const br = m.querySelector('[data-pv-zoom="1"]').getBoundingClientRect(), cr = m.querySelector('[data-pv-close]').getBoundingClientRect(); return {w: Math.round(br.width), h: Math.round(br.height), cw: Math.round(cr.width), ch: Math.round(cr.height)}; })(),
                   bg: getComputedStyle(m).backgroundColor, scrollCursor: m.querySelector('.pv-stage') ? getComputedStyle(m.querySelector('.pv-stage')).cursor : '' };
        }""")
        report["viewer_vertical"] = v1
        if v1["hidden"]: issues.append("viewer did not open from paper tap")
        if v1["count"] != "1 / 2": issues.append("viewer count wrong: %r" % v1["count"])
        if v1["badge"] != "노란 표시 4건" and v1["badge"] != "노란 표시 3건": issues.append("viewer badge page1: %r" % v1["badge"])
        if v1["zval"] != "100%": issues.append("viewer zoom default: %r" % v1["zval"])
        if v1["wraps"] != 2: issues.append("viewer wraps != 2")
        if not v1["r2"] or v1["r2"]["t"] < v1["r1"]["b"] - 1: issues.append("viewer pages not stacked vertically: %r" % v1)
        if v1["arrows"] != 0: issues.append("viewer prev/next arrows still present")
        if v1["scrollH"] <= v1["clientH"] + 4: issues.append("viewer not vertically scrollable: %r..%r" % (v1["scrollH"], v1["clientH"]))
        if not v1["painted"]: issues.append("viewer page1 not painted")
        if v1["zoomBtn"]["h"] < 44 or v1["zoomBtn"]["ch"] < 44: issues.append("viewer buttons <44: %r" % v1["zoomBtn"])
        if v1["scrollCursor"] == "zoom-in": issues.append("viewer paper cursor still zoom-in")
        await page.screenshot(path=os.path.join(VERIFY, "vscroll-3-zoom-vertical.png"))

        # 2쪽까지 세로 스크롤 → 쪽 표시 갱신
        await page.evaluate("""() => { const sc = document.getElementById('pvModalScroll'); const w = document.getElementById('pvMPg-1');
          sc.scrollTo({ top: w.offsetTop + document.getElementById('pvModalFlow').offsetTop, behavior: 'instant' }); }""")
        await page.wait_for_timeout(700)
        try:
            await page.wait_for_function("""() => { const c = document.querySelector('#pvMPg-1 canvas'); return c && c.width > 800; }""", timeout=10000)
        except Exception as e:
            issues.append("modal page2 canvas not rendered: %s" % e)
        await page.wait_for_timeout(500)
        v2 = await page.evaluate("""() => {
          const m = document.getElementById('pvModal'); const sc = document.getElementById('pvModalScroll');
          const w = document.getElementById('pvMPg-1'); const r = w.getBoundingClientRect(), sr = sc.getBoundingClientRect();
          const c = m.querySelector('#pvMPg-1 canvas'); const paintFn = (c) => { try { const ctx = c.getContext('2d'); const img = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < img.length; i += 4 * 53) { if (img[i] < 235 || img[i+1] < 235 || img[i+2] < 235) return true; } return false; } catch (e) { return false; } }; const painted = paintFn(c);
          return { scrollTop: Math.round(sc.scrollTop), count: m.querySelector('.pv-mcount').innerText.trim(),
                   badge: m.querySelector('.pv-mbadge').innerText.trim(), badgeHidden: m.querySelector('.pv-mbadge').hidden,
                   page2TopRel: Math.round(r.top - sr.top), painted: painted,
                   rects2: w.querySelectorAll('.pv-hl-rect').length,
                   rectKinds2: Array.from(w.querySelectorAll('.pv-hl-rect')).map(x => x.getAttribute('data-jump-kind') + ':' + x.getAttribute('data-jump-id')) };
        }""")
        report["viewer_scrolled"] = v2
        if v2["scrollTop"] <= 0: issues.append("viewer did not scroll down")
        if v2["count"] != "2 / 2": issues.append("viewer current page did not update: %r" % v2["count"])
        if v2["badge"] != "노란 표시 2건": issues.append("viewer badge page2: %r" % v2["badge"])
        if not v2["painted"]: issues.append("viewer page2 canvas not painted")
        if "노란 표시 2건" not in v1["labels"][1]: issues.append("modal page2 label: %r" % v1["labels"][1])

        # 확대 + + → 200%, 오버레이 정렬 확인, 다시 − − → 100%
        await page.locator('#pvModal [data-pv-zoom="1"]').click(); await page.wait_for_timeout(250)
        await page.locator('#pvModal [data-pv-zoom="1"]').click(); await page.wait_for_timeout(450)
        z1 = await page.evaluate("""() => { const m = document.getElementById('pvModal'), sc = document.getElementById('pvModalScroll'), flow = document.getElementById('pvModalFlow');
          const rect = m.querySelector('#pvMPg-1 .pv-hl-rect'); const page = m.querySelector('#pvMPg-1 .pv-page');
          const rr = rect ? rect.getBoundingClientRect() : null, pr = page.getBoundingClientRect();
          const rel = rr ? { l: (rr.left - pr.left) / pr.width, t: (rr.top - pr.top) / pr.height, w: rr.width / pr.width, h: rr.height / pr.height } : null;
          const st = rect ? rect.getAttribute('style') : '';
          return { zval: m.querySelector('.pv-zval').innerText.trim(), flowW: Math.round(flow.getBoundingClientRect().width), scrollW: sc.scrollWidth, clientW: sc.clientWidth, rel, style: st }; }""")
        report["viewer_zoomed"] = z1
        if z1["zval"] != "200%": issues.append("zoom not 200%%: %r" % z1["zval"])
        if z1["flowW"] < 600: issues.append("flow width not scaled at 200%%: %r" % z1["flowW"])
        if z1["scrollW"] <= z1["clientW"] + 20: issues.append("zoomed viewer not horizontally scrollable: %r" % z1)
        import re as _re
        mm = _re.search(r"left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%", z1["style"])
        if mm and z1["rel"]:
            exp = [float(mm.group(i)) / 100 for i in (1, 2, 3, 4)]
            got = [z1["rel"]["l"], z1["rel"]["t"], z1["rel"]["w"], z1["rel"]["h"]]
            if max(abs(a - b) for a, b in zip(exp, got)) > 0.02:
                issues.append("overlay misaligned at 200%%: %r vs %r" % (exp, got))
        await page.locator('#pvModal [data-pv-zoom="-1"]').click(); await page.wait_for_timeout(250)
        await page.locator('#pvModal [data-pv-zoom="-1"]').click(); await page.wait_for_timeout(450)
        z0 = await page.evaluate("() => ({zval: document.querySelector('#pvModal .pv-zval').innerText.trim(), count: document.querySelector('#pvModal .pv-mcount').innerText.trim()})")
        report["viewer_unzoomed"] = z0
        if z0["zval"] != "100%": issues.append("zoom back to 100%% failed: %r" % z0)
        if z0["count"] != "2 / 2": issues.append("current page lost after zoom: %r" % z0)

        # 뷰어 안 하이라이트 탭 → 뷰어 닫고 카드/점검으로 이동
        vt = await page.evaluate("""() => { const r = document.querySelector('#pvMPg-1 .pv-hl-rect[data-jump-kind]');
          return r ? { kind: r.getAttribute('data-jump-kind'), id: r.getAttribute('data-jump-id') } : null; }""")
        report["viewer_jump_target"] = vt
        if not vt: issues.append("no highlight in modal page2")
        else:
            await page.locator('#pvMPg-1 .pv-hl-rect[data-jump-kind]').first.click()
            await page.wait_for_timeout(1000)
            vj = await page.evaluate("""(t) => {
              const m = document.getElementById('pvModal');
              const out = { modalHidden: m.hidden, html: m.innerHTML.length, y: Math.round(window.scrollY) };
              if (t.kind === 'finding') {
                const card = document.querySelector('.rv-find[data-find="' + t.id + '"]');
                out.cardFound = !!card;
                if (card) { const cr = card.getBoundingClientRect(); out.open = card.classList.contains('open'); out.pulse = card.classList.contains('jump-focus'); out.cardTop = Math.round(cr.top); }
              } else {
                const row = document.getElementById('pfRow-' + t.id);
                out.rowFound = !!row; if (row) { out.pulse = row.classList.contains('jump-focus'); out.rowTop = Math.round(row.getBoundingClientRect().top); }
                out.filter = (document.querySelector('.pf-chip[aria-pressed="true"]')||{}).getAttribute ? document.querySelector('.pf-chip[aria-pressed="true"]').getAttribute('data-pf-filter') : '';
              }
              return out;
            }""", vt)
            report["viewer_jump"] = vj
            if not vj["modalHidden"] or vj["html"] != 0: issues.append("viewer did not close on highlight tap: %r" % vj)
            if vt["kind"] == "finding" and not (vj.get("open") and vj.get("pulse")): issues.append("viewer highlight did not open/pulse card: %r" % vj)
            if vt["kind"] == "proof" and not (vj.get("rowFound") and vj.get("pulse")): issues.append("viewer proof highlight did not jump: %r" % vj)
            if vt["kind"] != "finding" and vt["kind"] != "proof": issues.append("unexpected jump kind: %r" % vt)

        # '눌러서 크게 보기' 버튼으로도 열리고 ×로 닫힘
        await page.locator("[data-review-clear]").click(); await page.wait_for_timeout(300)

        # ── 5. 텍스트 문서: A4 시트 세로 흐름 + proof mark 필터 복귀 + finding mark ──
        await page.locator("[data-review-texttoggle]").click(); await page.wait_for_timeout(200)
        await page.locator("#reviewText").fill(TEXT_DOC)
        await page.locator("[data-review-run]").click()
        await page.wait_for_selector("#rvPreview .pv-sheet", timeout=8000)
        await page.wait_for_timeout(500)
        s1 = await page.evaluate("""() => {
          const pv = document.querySelector('#rvPreview');
          const marks = Array.from(pv.querySelectorAll('mark.pv-hl'));
          return { pages: pv.querySelectorAll('.pv-pgwrap').length, marks: marks.length,
                   kinds: marks.map(m => m.getAttribute('data-jump-kind') + ':' + m.getAttribute('data-jump-id')),
                   markTags: marks.slice(0, 3).map(m => m.tagName + '/' + getComputedStyle(m).cursor),
                   sheetBg: getComputedStyle(pv.querySelector('.pv-sheet')).backgroundColor,
                   sheetColor: getComputedStyle(pv.querySelector('.pv-sheet')).color,
                   labels: Array.from(pv.querySelectorAll('.pv-pglabel')).map(x => x.innerText.replace(/\\s+/g, ' ').trim()),
                   pfRows: Array.from(document.querySelectorAll('.pf-row')).map(r => r.id) };
        }""")
        report["sheet_flow"] = s1
        if s1["pages"] < 1: issues.append("text doc pages missing")
        if s1["marks"] < 4: issues.append("text doc marks too few: %r" % s1["marks"])
        if not any(k.startswith("proof:") for k in s1["kinds"]): issues.append("no proof mark: %r" % s1["kinds"])
        if not any(k.startswith("finding:") for k in s1["kinds"]): issues.append("no finding mark: %r" % s1["kinds"])
        if s1["sheetBg"] != "rgb(255, 255, 255)": issues.append("sheet not white: %r" % s1["sheetBg"])
        if not all("pointer" in x for x in s1["markTags"]): issues.append("mark cursor not pointer: %r" % s1["markTags"])
        await overflow("sheet flow")

        # proof mark: 필터로 가린 뒤 탭 → 전체 복귀 + 그 행으로 이동 + 펄스
        pm = await page.evaluate("""() => { const ms = Array.from(document.querySelectorAll('#rvPreview mark.pv-hl[data-jump-kind="proof"]'));
          for (const m of ms) { const row = document.getElementById('pfRow-' + m.getAttribute('data-jump-id')); if (!row) continue;
            const badge = row.querySelector('.pf-badge').innerText.trim(); return { id: m.getAttribute('data-jump-id'), badge, text: m.innerText.slice(0, 20) }; } return null; }""")
        report["proof_mark"] = pm
        if not pm: issues.append("no proof mark with row")
        else:
            hide_chip = "typo" if pm["badge"] != "표기·오타" else "style"
            await page.locator('.pf-chip[data-pf-filter="%s"]' % hide_chip).click()
            await page.wait_for_timeout(450)
            hidden_row = await page.evaluate("(id) => !document.getElementById('pfRow-' + id)", pm["id"])
            report["proof_hidden_before"] = hidden_row
            if not hidden_row: issues.append("could not hide proof row with filter %r" % hide_chip)
            # 필터 클릭 시 renderReview → 미리보기 다시 마운트, 마크 다시 찾아 클릭
            await page.evaluate("() => { const r = document.querySelector('#rvPreview mark.pv-hl[data-jump-kind=\"proof\"][data-jump-id=\"%s\"]'); if (r) r.scrollIntoView({block:'center'}); }" % pm["id"])
            await page.wait_for_timeout(200)
            await page.locator('#rvPreview mark.pv-hl[data-jump-kind="proof"][data-jump-id="%s"]' % pm["id"]).first.click()
            await page.wait_for_timeout(900)
            pj = await page.evaluate("""(id) => {
              const row = document.getElementById('pfRow-' + id); const act = document.querySelector('.pf-chip[aria-pressed="true"]');
              return { found: !!row, pulse: row ? row.classList.contains('jump-focus') : false, filter: act ? act.getAttribute('data-pf-filter') : '',
                       rowTop: row ? Math.round(row.getBoundingClientRect().top) : -1, modalHidden: document.getElementById('pvModal').hidden };
            }""", pm["id"])
            report["proof_jump"] = pj
            if not pj["found"]: issues.append("proof row not found after jump")
            if pj["filter"] != "all": issues.append("proof filter not reset to 전체: %r" % pj["filter"])
            if not pj["pulse"]: issues.append("proof row pulse missing")
            if not pj["modalHidden"]: issues.append("viewer opened on proof mark tap")
            if not (20 <= pj["rowTop"] <= 420): issues.append("proof row not scrolled into view: %r" % pj["rowTop"])
            await page.screenshot(path=os.path.join(VERIFY, "vscroll-6-proof-jump.png"))

        # finding mark in sheet → card open + pulse
        fm = await page.evaluate("""() => { const m = document.querySelector('#rvPreview mark.pv-hl[data-jump-kind="finding"]'); return m ? m.getAttribute('data-jump-id') : null; }""")
        report["sheet_finding_mark"] = fm
        if fm is not None:
            await page.evaluate("() => { const r = document.querySelector('#rvPreview mark.pv-hl[data-jump-kind=\"finding\"]'); if (r) r.scrollIntoView({block:'center'}); }")
            await page.wait_for_timeout(200)
            await page.locator('#rvPreview mark.pv-hl[data-jump-kind="finding"]').first.click()
            await page.wait_for_timeout(900)
            fj = await page.evaluate("""(id) => { const c = document.querySelector('.rv-find[data-find="' + id + '"]');
              return c ? { open: c.classList.contains('open'), pulse: c.classList.contains('jump-focus'), modalHidden: document.getElementById('pvModal').hidden, top: Math.round(c.getBoundingClientRect().top) } : { missing: true }; }""", fm)
            report["sheet_finding_jump"] = fj
            if not (fj.get("open") and fj.get("pulse")): issues.append("sheet finding mark did not open/pulse card: %r" % fj)
            if not fj.get("modalHidden"): issues.append("viewer opened on sheet finding mark")

        # '눌러서 크게 보기' 버튼 → 뷰어 → × 닫기
        await page.locator("[data-review-clear]").click(); await page.wait_for_timeout(300)

        # ── 6. 긴 .hwp (198쪽급) — 로컬 첨부만 사용 ──
        if os.path.exists(HWP_PATH):
            t0 = time.time()
            await page.locator("#reviewFile").set_input_files(HWP_PATH)
            try:
                await page.wait_for_selector("#rvPreview .pv-pgwrap", timeout=60000)
            except Exception as e:
                issues.append("hwp preview did not appear: %s" % e)
            load_s = round(time.time() - t0, 2)
            await page.wait_for_timeout(900)
            h1 = await page.evaluate("""() => {
              const pv = document.querySelector('#rvPreview'); if (!pv) return null;
              const sc = document.getElementById('pvScroll');
              const wraps = Array.from(pv.querySelectorAll('.pv-pgwrap'));
              const rendered = wraps.filter(w => w.getAttribute('data-rendered') === '1');
              const btn = pv.querySelector('[data-pv-all]');
              const bar = pv.querySelector('.pvp-longbar');
              return { pages: wraps.length, rendered: rendered.length, scrollTop: Math.round(sc.scrollTop), scrollH: sc.scrollHeight,
                       cur: (pv.querySelector('.pvp-cur')||{}).innerText.trim(), pills: pv.querySelectorAll('.pvp-pill').length,
                       longbar: bar ? bar.innerText.replace(/\\s+/g, ' ').trim() : '', btn: btn ? btn.innerText.trim() : '',
                       badge: (pv.querySelector('.pvp-badge')||{}).innerText.trim(),
                       marksInRendered: Array.from(rendered).reduce((n, w) => n + w.querySelectorAll('mark.pv-hl').length, 0),
                       note: (document.querySelector('.rv-note')||{}).innerText.trim().slice(0, 80) };
            }""")
            report["hwp_first"] = {"load_sec": load_s, **(h1 or {})}
            if not h1: issues.append("hwp preview missing")
            else:
                if h1["pages"] <= 20: issues.append("hwp pages not > 20: %r" % h1["pages"])
                if h1["rendered"] >= h1["pages"] and h1["pages"] > 30: issues.append("long hwp rendered all pages at once: %r/%r" % (h1["rendered"], h1["pages"]))
                if not h1["btn"] or "전체" not in h1["btn"] or "쪽 보기" not in h1["btn"]: issues.append("전체 N쪽 보기 button missing: %r" % h1["btn"])
                if load_s > 25: issues.append("hwp preview too slow: %ss" % load_s)
                if h1["pages"] > 20 and h1["scrollTop"] <= 0 and h1["cur"].split("쪽")[0].strip() not in ("1",):
                    issues.append("hwp did not start near first issue page: %r" % h1["cur"])
                await toast_gone()
                await scroll_window("#rvPreview", 60)
                await page.screenshot(path=os.path.join(VERIFY, "vscroll-4-hwp-long-light.png"))
                # 끝 쪽으로 스크롤 → 지연 렌더 확인
                await page.evaluate("""() => { const sc = document.getElementById('pvScroll'); sc.scrollTop = sc.scrollHeight; }""")
                await page.wait_for_timeout(1200)
                h2 = await page.evaluate("""() => { const pv = document.querySelector('#rvPreview'); const wraps = Array.from(pv.querySelectorAll('.pv-pgwrap'));
                  const sc = document.getElementById('pvScroll'); const last = wraps[wraps.length - 1];
                  const rendered = wraps.filter(w => w.getAttribute('data-rendered') === '1');
                  const lr = last.getBoundingClientRect(), sr = sc.getBoundingClientRect();
                  return { lastRendered: last.getAttribute('data-rendered') === '1', rendered: rendered.length, cur: (pv.querySelector('.pvp-cur')||{}).innerText.trim(),
                           lastVisible: lr.top < sr.bottom && lr.bottom > sr.top, scrollTop: Math.round(sc.scrollTop) }; }""")
                report["hwp_bottom"] = h2
                if not h2["lastRendered"]: issues.append("hwp last page not lazily rendered at bottom: %r" % h2)
                if h2["rendered"] > 30: issues.append("hwp lazy keeps too many rendered: %r" % h2["rendered"])
                # 전체 N쪽 보기 → 배치로 전부 펼침
                await page.evaluate("() => { document.getElementById('pvScroll').scrollTop = 0; document.querySelector('#rvPreview [data-pv-all]').scrollIntoView({block:'center'}); }")
                await page.wait_for_timeout(250)
                await page.locator("#rvPreview [data-pv-all]").click()
                try:
                    await page.wait_for_function("""() => { const b = document.querySelector('#rvPreview [data-pv-all]'); return b && /펼침/.test(b.innerText); }""", timeout=30000)
                except Exception as e:
                    issues.append("전체 N쪽 보기 did not finish: %s" % e)
                await page.wait_for_timeout(300)
                h3 = await page.evaluate("""() => { const pv = document.querySelector('#rvPreview'); const wraps = Array.from(pv.querySelectorAll('.pv-pgwrap'));
                  return { pages: wraps.length, rendered: wraps.filter(w => w.getAttribute('data-rendered') === '1').length, btn: (pv.querySelector('[data-pv-all]')||{}).innerText.trim(),
                           marks: pv.querySelectorAll('mark.pv-hl').length, links: pv.querySelectorAll('mark.pv-hl[data-jump-kind]').length }; }""")
                report["hwp_all"] = h3
                if h3["rendered"] != h3["pages"]: issues.append("전체 보기 did not render all pages: %r/%r" % (h3["rendered"], h3["pages"]))
                if h3["marks"] < 1: issues.append("hwp highlights missing")
                await overflow("hwp long")
                # 긴 문서는 지우기
                await page.locator("[data-review-clear]").click(); await page.wait_for_timeout(350)
        else:
            report["hwp_first"] = "missing fixture"

        # ── 7. 다시 PDF: '눌러서 크게 보기' 버튼 + 다크 모드 + 360 ──
        await page.locator("#reviewFile").set_input_files(pdf_path)
        await page.wait_for_selector("#rvPreview .pv-pgwrap", timeout=30000)
        await page.wait_for_timeout(700)
        await page.evaluate("() => window.scrollTo(0, 0)")
        await page.locator("#rvPreview .pvp-zoomhint").click()
        await page.wait_for_selector("#pvModal:not([hidden]) .pv-modal-bar", timeout=5000)
        await page.wait_for_timeout(500)
        btn_open = await page.evaluate("() => !document.getElementById('pvModal').hidden")
        report["zoomhint_opens_viewer"] = btn_open
        if not btn_open: issues.append("zoom hint button did not open viewer")
        await page.keyboard.press("Escape"); await page.wait_for_timeout(300)
        if not await page.evaluate("() => document.getElementById('pvModal').hidden"): issues.append("viewer did not close on Escape")

        # 다크
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(500)
        d1 = await page.evaluate("""() => { const pv = document.querySelector('#rvPreview'); const sc = document.getElementById('pvScroll'); const r = pv.querySelector('.pv-hl-rect');
          return { theme: document.documentElement.getAttribute('data-theme'), scrollBg: getComputedStyle(sc).backgroundColor,
                   labelColor: getComputedStyle(pv.querySelector('.pv-pglabel')).color, rectBg: r ? getComputedStyle(r).backgroundColor : '',
                   pgnumBg: getComputedStyle(pv.querySelector('.pv-pgnum')).backgroundColor }; }""")
        report["dark"] = d1
        if d1["theme"] != "dark": issues.append("dark toggle failed")
        if d1["scrollBg"] != "rgb(38, 40, 46)": issues.append("dark scroll bg wrong: %r" % d1["scrollBg"])
        if "rgba(255, 224, 51" not in d1["rectBg"]: issues.append("dark rect color wrong: %r" % d1["rectBg"])
        await overflow("dark")
        await scroll_window("#rvPreview", 60)
        await page.screenshot(path=os.path.join(VERIFY, "vscroll-5-pdf-vertical-dark.png"))
        # 다크에서도 하이라이트 jump 동작
        dk_t = await page.evaluate("""() => { const rr = document.querySelector('#rvPreview .pv-hl-rect[data-jump-kind="finding"]'); return rr ? rr.getAttribute('data-jump-id') : null; }""")
        if dk_t is not None:
            await page.locator('#rvPreview .pv-hl-rect[data-jump-kind="finding"]').first.click()
            await page.wait_for_timeout(900)
            dkj = await page.evaluate("""(id) => { const c = document.querySelector('.rv-find[data-find="' + id + '"]'); return c ? {open: c.classList.contains('open'), pulse: c.classList.contains('jump-focus'), y: Math.round(window.scrollY)} : {missing:true}; }""", dk_t)
            report["dark_jump"] = dkj
            if not (dkj.get("open") and dkj.get("pulse")): issues.append("dark jump failed: %r" % dkj)
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(400)

        # 360×800
        await page.set_viewport_size({"width": 360, "height": 800}); await page.wait_for_timeout(500)
        await overflow("360 preview")
        await page.evaluate("() => window.scrollTo(0, 0)"); await page.wait_for_timeout(200)
        await overflow("360 top")
        await page.set_viewport_size({"width": 390, "height": 844}); await page.wait_for_timeout(300)

        # 지우기
        await page.locator("[data-review-clear]").click(); await page.wait_for_timeout(350)
        cl = await page.evaluate("() => ({prev: !!document.querySelector('#rvPreview'), modalHidden: document.getElementById('pvModal').hidden, sum: !!document.querySelector('.rv-sumcard')})")
        report["after_clear"] = cl
        if cl["prev"] or cl["sum"] or not cl["modalHidden"]: issues.append("clear did not reset: %r" % cl)

        report["pageerrors"] = errors
        report["issues"] = issues
        await browser.close()

    out = os.path.join(VERIFY, "vscroll_check_%s.json" % MODE)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print(json.dumps({k: report[k] for k in ("version", "issues", "pageerrors")}, ensure_ascii=False))
    print("issues:", len(issues), "errors:", len(errors))
    for x in issues: print("  ISSUE:", x)
    for x in errors: print("  ERR:", x)

asyncio.run(main())
