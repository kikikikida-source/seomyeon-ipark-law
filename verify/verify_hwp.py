# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — .hwp(HWP 5.0) 읽기 + 문장·맞춤법·오타 점검 검증
사용: python3 verify/verify_hwp.py [local|live]
검증(390×844, 라이트·다크):
  1) 회의 검토 탭 초기 상태 — .hwp accept, 지원 형식 안내, hwp-convert 지연 로딩(초기 요청 없음)
  2) 실제 HWP5 관리규약 파일 업로드(로컬 경로만 사용, 저장소에 복사하지 않음)
     → '한글 파일에서 글자 추출' 안내, 본문 50,000자 이상, 조항별 진단·잠재 쟁점·맞춤법 섹션 렌더
  3) 오타·맞춤법이 섞인 현실적인 회의 공고문으로 전 분류(맞춤법·조사·띄어쓰기·어색한 문장·표기·오타) 검출
     → 필터 칩 5개 동작, 하이라이트·제안·설명 표시, 요약 복사에 점검 건수 포함
  4) 문제 없는 문장은 초록 확인 카드 표시
  5) 예시 버튼·txt 업로드·자동 진단 동작(회귀 없음)
  6) 오류 안내: 잘못된 .hwp / 비밀번호 .hwp / CDN 실패 / 본문 없음 (로컬 모드)
  7) pageerror 0, 가로 넘침 0
증빙: verify/hwp-1-review-result-light.png, verify/hwp-3-proofread-light.png,
      verify/hwp-2-upload-area-dark.png, verify/hwp_check_{mode}.json
"""
import asyncio, os, sys, json, threading, functools, tempfile
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/libs/root/usr/lib/x86_64-linux-gnu:/workspace/libs/usr/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
ROOT = "/workspace/seomyeon-ipark-law"
VERIFY = os.path.join(ROOT, "verify")
HWP_PATH = "/workspace/attachments/2026-12-24/서면아이파크 관리규약(26.05.01.)-5eafcebc21f04c5c813a9ec06d5e2a50.hwp"
HWP_CDN = "https://cdn.jsdelivr.net/npm/hwp-convert@1.13.0/dist/browser/hwp-convert.browser.mjs"
UA = "Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

if MODE == "local":
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = "http://127.0.0.1:%d/" % srv.server_address[1]
else:
    BASE = "https://kikikikida-source.github.io/seomyeon-ipark-law/"

SAMPLE_NOTICE = """2026년 12월 정기 입주자대표회의 공고문

1. 회의일시: 2026.13.32. 오후 7시 (장소: 관리동 회의실
2. 안건: 장기수선충당금를 활용한 복도 도장 공사 집행의 건
3. 공고 기간: 몇일 전부터 게시판에 공고하며, 과반수 이상의 찬성으로 의결한다.
4. 의결 결과는 되어지는 대로 입주민를 대상으로 안내하며, 비용 결재는 총무이사가 진행한다.
5. 입주민의 역활을 안내하기 위해 할수있다 는 내용을 포함한다..
6. 세부 내역은 행정실에 문의 바라며, 2월 30일까지 의견을 제출 받는다.
7. 동별 대표자는 100,00 원의 수당을 지급 받을수있으며 회의 참석에 제한이 없다.
8. 미리 사전에 협의하지 않은 공사는 금일 공고하며 역전앞 공사를 다시 재검토 한다.
(끝"""

CLEAN_TEXT = "입주자대표회의는 안건을 의결하였다. 회의록은 7일 이내에 공개한다."

async def wait_toast_gone(page):
    try:
        await page.wait_for_function("() => { const t = document.getElementById('toast'); return !t || t.hidden; }", timeout=5000)
    except Exception:
        pass

async def scroll_to_box(page):
    await page.evaluate("""() => {
      const box = document.querySelector('#reviewBody .rv-box');
      if (!box) return;
      const y = box.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo(0, Math.max(0, y));
    }""")
    await page.wait_for_timeout(250)

async def metrics(page, label, issues):
    m = await page.evaluate("""() => ({
      sw: document.documentElement.scrollWidth, vw: window.innerWidth,
      bodySw: document.body.scrollWidth,
      theme: document.documentElement.getAttribute('data-theme')
    })""")
    if m["sw"] > m["vw"] + 1 or m["bodySw"] > m["vw"] + 1:
        issues.append("%s horizontal overflow %r" % (label, m))
    return m

async def proof_state(page):
    return await page.evaluate("""() => {
      const sec = document.getElementById('pfSection');
      const card = document.querySelector('#reviewBody .pf-card');
      const rows = Array.from(document.querySelectorAll('#reviewBody .pf-row')).map(r => ({
        badge: (r.querySelector('.pf-badge')||{}).textContent || '',
        snip: (r.querySelector('.pf-snip')||{}).textContent || '',
        mark: (r.querySelector('.pf-snip mark')||{}).textContent || '',
        fix: (r.querySelector('.pf-fix')||{}).textContent || '',
        why: (r.querySelector('.pf-why')||{}).textContent || ''
      }));
      const chips = Array.from(document.querySelectorAll('#reviewBody .pf-chip')).map(c => ({
        key: c.getAttribute('data-pf-filter'), label: c.textContent.trim(), pressed: c.getAttribute('aria-pressed')
      }));
      const ok = document.querySelector('#reviewBody .pf-ok');
      return {
        hasSec: !!sec, secTitle: sec ? sec.textContent : '',
        hasCard: !!card, chipCount: chips.length, chips: chips,
        rowCount: rows.length, rows: rows,
        okVisible: !!ok, okText: ok ? ok.textContent : '',
        disc: (document.querySelector('#reviewBody .pf-disc')||{}).textContent || '',
        cap: (document.querySelector('#reviewBody .pf-cap')||{}).textContent || '',
        pfOverflow: card ? (card.scrollWidth - card.clientWidth) : 0
      };
    }""")

async def main():
    issues, errors, report = [], [], {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                        user_agent=UA, locale="ko-KR", color_scheme="light",
                                        permissions=["clipboard-read", "clipboard-write"])
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        boot = "?tab=review&cb=hwpcheck%s" % ("live" if MODE == "live" else "")
        await page.goto(BASE + boot, wait_until="load")
        await page.wait_for_function("window.__smipLawApp && document.querySelector('#reviewBody .rv-box')", timeout=20000)
        await page.wait_for_timeout(500)

        # ── 1. 초기 상태·지연 로딩 ──
        init = await page.evaluate("""() => {
          const inp = document.getElementById('reviewFile');
          const lab = document.querySelector('#reviewBody .rv-file');
          const fmt = document.querySelector('#reviewBody .rv-fmt');
          const res = performance.getEntriesByType('resource').map(r => r.name);
          return {
            accept: inp ? inp.getAttribute('accept') : '',
            label: lab ? lab.textContent.trim() : '',
            fmt: fmt ? fmt.textContent.trim() : '',
            hwpReqOnLoad: res.some(n => n.indexOf('hwp-convert') !== -1),
            pdfReqOnLoad: res.some(n => n.indexOf('pdfjs') !== -1),
            textarea: !!document.getElementById('reviewText')
          };
        }""")
        report["initial"] = init
        for ext in [".hwp", ".hwpx", ".pdf", ".txt"]:
            if ext not in init["accept"]:
                issues.append("accept missing %s: %r" % (ext, init["accept"]))
        for ext in [".hwp", ".hwpx", ".pdf", ".txt", ".md", ".csv"]:
            if ext not in init["fmt"]:
                issues.append("rv-fmt missing %s: %r" % (ext, init["fmt"]))
        if init["hwpReqOnLoad"]:
            issues.append("hwp-convert loaded on initial page load (should be lazy)")
        if init["pdfReqOnLoad"]:
            issues.append("pdfjs loaded on initial page load")

        # ── 2. 실제 HWP5 파일 업로드 ──
        t0 = asyncio.get_event_loop().time()
        await page.set_input_files("#reviewFile", HWP_PATH)
        try:
            await page.wait_for_function(
                "() => { const n = document.querySelector('#reviewBody .rv-note'); return n && /한글 파일에서 글자 추출|본문 글씨를 찾지 못|한글 파일 변환 도구|비밀번호가 걸린|이 형식의 한글/.test(n.textContent); }",
                timeout=90000)
        except Exception as e:
            issues.append("hwp extraction wait timeout: %s" % e)
        await page.wait_for_timeout(600)
        hwp_res = await page.evaluate("""() => {
          const ta = document.getElementById('reviewText');
          const note = document.querySelector('#reviewBody .rv-note');
          const hwpReq = performance.getEntriesByType('resource').some(r => r.name.indexOf('hwp-convert') !== -1);
          return {
            len: ta ? ta.value.length : 0,
            head: ta ? ta.value.slice(0, 120) : '',
            note: note ? note.textContent : '',
            hwpReq: hwpReq,
            sumcard: !!document.querySelector('#reviewBody .rv-sumcard'),
            findings: document.querySelectorAll('#reviewBody .rv-find').length,
            potential: document.querySelectorAll('#reviewBody .rv-pot').length,
            meta: (document.querySelector('#reviewBody .rv-meta')||{}).textContent || '',
            pfSec: !!document.getElementById('pfSection'),
            pfTitle: (document.getElementById('pfSection')||{}).textContent || '',
            pfChips: document.querySelectorAll('#reviewBody .pf-chip').length
          };
        }""")
        report["hwp_upload"] = {k: v for k, v in hwp_res.items() if k != "head"}
        report["hwp_upload"]["head"] = hwp_res["head"]
        report["hwp_upload"]["elapsed_sec"] = round(asyncio.get_event_loop().time() - t0, 1)
        if "한글 파일에서 글자 추출" not in hwp_res["note"]:
            issues.append("hwp note unexpected: %r" % hwp_res["note"])
        if hwp_res["len"] <= 50000:
            issues.append("hwp extracted text too short: %d" % hwp_res["len"])
        if not hwp_res["hwpReq"]:
            issues.append("hwp-convert was not requested after .hwp upload")
        if not hwp_res["sumcard"]:
            issues.append("hwp upload did not auto-run review (no sumcard)")
        if hwp_res["findings"] < 1:
            issues.append("hwp review produced no findings")
        if not hwp_res["pfSec"] or hwp_res["pfChips"] != 5:
            issues.append("proofreading section missing after hwp upload: %r" % (hwp_res["pfSec"], hwp_res["pfChips"]))
        await scroll_to_box(page)
        await wait_toast_gone(page)
        await page.wait_for_timeout(150)
        await metrics(page, "390 hwp result light", issues)
        if MODE == "live":
            await page.screenshot(path=os.path.join(VERIFY, "hwp-1-review-result-light.png"))
        else:
            await page.screenshot(path=os.path.join(VERIFY, "hwp_local-1-review-result-light.png"))
        # hwp 진단 결과의 맞춤법 섹션 요약
        hp = await proof_state(page)
        report["hwp_upload"]["proof_rows"] = hp["rowCount"]
        report["hwp_upload"]["proof_sec_title"] = hp["secTitle"]
        report["hwp_upload"]["proof_cap"] = hp["cap"]

        # ── 3. 맞춤법·오타 점검 샘플 ──
        await page.locator("[data-review-clear]").click()
        await page.wait_for_timeout(200)
        await page.locator("#reviewText").fill(SAMPLE_NOTICE)
        await page.locator("[data-review-run]").click()
        await page.wait_for_function("document.querySelector('#reviewBody .pf-card')", timeout=15000)
        await page.wait_for_timeout(500)
        st = await proof_state(page)
        report["proof_sample"] = {
            "secTitle": st["secTitle"], "chips": st["chips"], "rowCount": st["rowCount"],
            "rows": st["rows"], "disc": st["disc"], "cap": st["cap"]
        }
        if st["rowCount"] < 10:
            issues.append("proofreading sample rows too few: %d" % st["rowCount"])
        if st["pfOverflow"] > 1:
            issues.append("proof card overflow: %r" % st["pfOverflow"])
        all_txt = " | ".join(r["badge"] + ":" + r["snip"] + "=>" + r["fix"] for r in st["rows"])
        report["proof_sample"]["all"] = all_txt
        # 기대 항목
        exp = [
            ("맞춤법·용어", "몇일", "며칠"),
            ("맞춤법·용어", "역활", "역할"),
            ("맞춤법·용어", "결재", "결제"),
            ("조사", "장기수선충당금를", "장기수선충당금을"),
            ("띄어쓰기", "할수있다", "할 수 있다"),
            ("어색한 문장", "과반수", "과반수"),
            ("어색한 문장", "되어지는", "되는"),
            ("표기·오타", "2026.13.32", ""),
            ("표기·오타", "2월 30일", ""),
            ("표기·오타", "(", ""),
            ("표기·오타", "..", ""),
            ("표기·오타", "100,00", "10,000"),
        ]
        for badge, mark, fix in exp:
            hit = any((r["badge"] == badge and mark in r["snip"] and (not fix or fix in r["fix"])) for r in st["rows"])
            if not hit:
                issues.append("expected proof issue missing: %s / %s / %s" % (badge, mark, fix))
        # 제안·설명·하이라이트 존재
        for r in st["rows"]:
            if not r["mark"]:
                issues.append("row without <mark>: %r" % (r,))
            if not r["fix"].startswith("→ "):
                issues.append("row without → suggestion: %r" % (r,))
            if len(r["why"]) < 4:
                issues.append("row without explanation: %r" % (r,))
        # 필터 칩 동작
        filter_counts = {}
        for key in ["spelling", "josa-spacing", "style", "typo", "all"]:
            await page.locator('[data-pf-filter="%s"]' % key).click()
            await page.wait_for_timeout(250)
            fs = await proof_state(page)
            badges = sorted(set(r["badge"] for r in fs["rows"]))
            filter_counts[key] = {"rowCount": fs["rowCount"], "badges": badges,
                                  "pressed": [c["key"] for c in fs["chips"] if c["pressed"] == "true"]}
            if key == "spelling" and (badges != ["맞춤법·용어"]):
                issues.append("spelling filter badges wrong: %r" % badges)
            if key == "josa-spacing" and not set(badges).issubset({"조사", "띄어쓰기"}):
                issues.append("josa-spacing filter badges wrong: %r" % badges)
            if key == "style" and (badges != ["어색한 문장"] if badges else False):
                issues.append("style filter badges wrong: %r" % badges)
            if key == "typo" and (badges != ["표기·오타"] if badges else False):
                issues.append("typo filter badges wrong: %r" % badges)
            if fs["rowCount"] < 1:
                issues.append("filter %s shows no rows" % key)
            if key in ("spelling", "josa-spacing", "style", "typo"):
                await page.evaluate("window.scrollTo(0, Math.max(0, (document.getElementById('pfSection')||{getBoundingClientRect:()=>({top:0})}).getBoundingClientRect().top + window.scrollY - 64))")
                await page.wait_for_timeout(150)
        report["filters"] = filter_counts
        # 요약 복사에 점검 건수 포함
        await page.locator('[data-pf-filter="all"]').click()
        await page.wait_for_timeout(200)
        try:
            await page.locator("[data-copy-review]").click()
            await page.wait_for_timeout(300)
            clip = await page.evaluate("navigator.clipboard.readText()")
            report["copy_has_proof"] = ("문장·맞춤법·오타 점검" in clip)
            if "문장·맞춤법·오타 점검" not in clip:
                issues.append("copy summary missing proofreading count")
        except Exception as e:
            report["copy_has_proof"] = "skip: %s" % e
        # 맞춤법 섹션 스크린샷
        await page.evaluate("""() => {
          const el = document.getElementById('pfSection');
          if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 56));
        }""")
        await wait_toast_gone(page)
        await page.wait_for_timeout(250)
        await metrics(page, "390 proof sample light", issues)
        if MODE == "live":
            await page.screenshot(path=os.path.join(VERIFY, "hwp-3-proofread-light.png"))
        else:
            await page.screenshot(path=os.path.join(VERIFY, "hwp_local-3-proofread-light.png"))

        # ── 4. 문제 없는 문장 → 초록 확인 카드 ──
        await page.locator("[data-review-clear]").click()
        await page.wait_for_timeout(200)
        await page.locator("#reviewText").fill(CLEAN_TEXT)
        await page.locator("[data-review-run]").click()
        await page.wait_for_timeout(500)
        cs = await proof_state(page)
        report["clean"] = {"okVisible": cs["okVisible"], "okText": cs["okText"], "secTitle": cs["secTitle"]}
        if not cs["okVisible"] or "뚜렷한 맞춤법·오타·어색한 문장이 보이지 않아요" not in cs["okText"]:
            issues.append("clean text did not show green confirmation card: %r" % (cs,))

        # ── 5. 예시 버튼·txt 업로드 회귀 ──
        await page.locator("[data-review-clear]").click()
        await page.wait_for_timeout(200)
        await page.locator('[data-sample="0"]').click()
        await page.wait_for_timeout(300)
        sx = await page.evaluate("document.getElementById('reviewText').value.length")
        await page.locator("[data-review-run]").click()
        await page.wait_for_timeout(500)
        ex = await page.evaluate("""() => ({
          sumcard: !!document.querySelector('#reviewBody .rv-sumcard'),
          findings: document.querySelectorAll('#reviewBody .rv-find').length,
          pfSec: !!document.getElementById('pfSection'),
          pfChips: document.querySelectorAll('#reviewBody .pf-chip').length,
          pfOk: !!document.querySelector('#reviewBody .pf-ok')
        })""")
        report["sample_regression"] = {"sampleLen": sx, "afterRun": ex}
        if sx < 50 or not ex["sumcard"] or ex["findings"] < 1 or not ex["pfSec"]:
            issues.append("sample button regression: %r / %r" % (sx, ex))

        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as tf:
            tf.write("2026년 12월 회의 공고문입니다. 몇일 전에 공고하며 역활을 안내합니다.")
            TXT_PATH = tf.name
        await page.locator("[data-review-clear]").click()
        await page.wait_for_timeout(200)
        await page.set_input_files("#reviewFile", TXT_PATH)
        await page.wait_for_function("() => { const n = document.querySelector('#reviewBody .rv-note'); return n && /불러옴/.test(n.textContent); }", timeout=10000)
        await page.wait_for_function("document.querySelector('#reviewBody .rv-sumcard')", timeout=10000)
        await page.wait_for_timeout(400)
        tp = await proof_state(page)
        txt_res = await page.evaluate("""() => ({
          note: (document.querySelector('#reviewBody .rv-note')||{}).textContent || '',
          sumcard: !!document.querySelector('#reviewBody .rv-sumcard'),
          textLen: document.getElementById('reviewText').value.length
        })""")
        txt_res["rows"] = tp["rows"][:4]
        report["txt_upload"] = txt_res
        if not txt_res["sumcard"] or txt_res["textLen"] < 20:
            issues.append("txt upload regression: %r" % (txt_res,))
        if not any("몇일" in r["snip"] and "며칠" in r["fix"] for r in tp["rows"]):
            issues.append("txt upload proofreading missing 몇일→며칠: %r" % (tp["rows"][:3],))
        os.unlink(TXT_PATH)

        # ── 6. 다크 모드 업로드 영역 스크린샷 ──
        await page.locator("[data-review-clear]").click()
        await page.wait_for_timeout(200)
        await page.evaluate("window.scrollTo(0,0)")
        await page.locator("[data-hdr-theme]").click()
        await page.wait_for_timeout(450)
        theme_now = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        report["dark_theme"] = theme_now
        if theme_now != "dark":
            issues.append("dark theme not applied: %r" % theme_now)
        await scroll_to_box(page)
        await page.wait_for_timeout(300)
        dark = await page.evaluate("""() => {
          const lab = document.querySelector('#reviewBody .rv-file');
          const fmt = document.querySelector('#reviewBody .rv-fmt');
          if (!lab) return null;
          const r = lab.getBoundingClientRect(), fr = fmt ? fmt.getBoundingClientRect() : null;
          const cs = getComputedStyle(fmt || lab);
          return { label: lab.textContent.trim(), fmt: fmt ? fmt.textContent.trim() : '',
                   visible: r.top >= 0 && r.bottom <= innerHeight, fmtVisible: fr ? (fr.top >= 0 && fr.bottom <= innerHeight) : false,
                   color: cs.color, bg: getComputedStyle(document.body).backgroundColor };
        }""")
        report["dark_upload_area"] = dark
        if not dark or not dark["visible"] or not dark["fmtVisible"]:
            issues.append("dark upload area not in viewport: %r" % (dark,))
        await metrics(page, "390 dark upload area", issues)
        if MODE == "live":
            await page.screenshot(path=os.path.join(VERIFY, "hwp-2-upload-area-dark.png"))
        else:
            await page.screenshot(path=os.path.join(VERIFY, "hwp_local-2-upload-area-dark.png"))

        # ── 7. 오류 안내 (로컬 전용) ──
        if MODE == "local":
            err_cases = {}
            # 7a. 잘못된 .hwp
            with tempfile.NamedTemporaryFile("wb", suffix=".hwp", delete=False) as bf:
                bf.write(b"not a real hwp file \x00\x01\x02" * 4)
                BAD_HWP = bf.name
            c2 = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, user_agent=UA, locale="ko-KR")
            p2 = await c2.new_page()
            await p2.goto(BASE + "?tab=review&cb=hwperr1", wait_until="load")
            await p2.wait_for_function("window.__smipLawApp && document.querySelector('#reviewBody .rv-box')", timeout=15000)
            await p2.set_input_files("#reviewFile", BAD_HWP)
            await p2.wait_for_function("() => { const n = document.querySelector('#reviewBody .rv-note'); return n && /이 형식의 한글 파일|한글 파일 변환 도구|본문 글씨를/.test(n.textContent); }", timeout=30000)
            err_cases["invalid"] = await p2.evaluate("document.querySelector('#reviewBody .rv-note').textContent")
            if "이 형식의 한글 파일은 브라우저에서 읽을 수 없어요" not in err_cases["invalid"]:
                issues.append("invalid hwp message wrong: %r" % err_cases["invalid"])
            await c2.close()
            os.unlink(BAD_HWP)

            # 7b. 비밀번호 / 7c. CDN 실패 / 7d. 본문 없음 (CDN 응답 스텁)
            stubs = [
                ("encrypted", 200, "application/javascript", "export async function hwpToText(){ const e = new Error('encrypted'); e.name = 'HwpEncryptedError'; throw e; }", "비밀번호가 걸린 한글 파일은 브라우저에서 열 수 없어요."),
                ("cdn", None, None, None, "한글 파일 변환 도구를 불러오지 못했어요"),
                ("empty", 200, "application/javascript", "export async function hwpToText(){ return '   \\n  '; }", "본문 글씨를 찾지 못했어요"),
            ]
            for name, status, ctype, body, expect in stubs:
                cx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, user_agent=UA, locale="ko-KR")
                px = await cx.new_page()
                if status is None:
                    await px.route(HWP_CDN, lambda route: route.abort())
                else:
                    async def _fulfill(route, request=None, b=body, ct=ctype, st=status):
                        await route.fulfill(status=st, content_type=ct, body=b)
                    await px.route(HWP_CDN, _fulfill)
                await px.goto(BASE + "?tab=review&cb=hwperr-" + name, wait_until="load")
                await px.wait_for_function("window.__smipLawApp && document.querySelector('#reviewBody .rv-box')", timeout=15000)
                await px.set_input_files("#reviewFile", HWP_PATH)
                try:
                    await px.wait_for_function("(t) => { const n = document.querySelector('#reviewBody .rv-note'); return n && n.textContent.indexOf(t) !== -1; }", arg=expect, timeout=30000)
                except Exception as e:
                    issues.append("%s error case timeout: %s" % (name, e))
                err_cases[name] = await px.evaluate("(document.querySelector('#reviewBody .rv-note')||{}).textContent || ''")
                if expect not in err_cases[name]:
                    issues.append("%s error message wrong: %r" % (name, err_cases[name]))
                await cx.close()
            report["error_cases"] = err_cases

        report["pageerrors"] = errors
        report["issues"] = issues
        await ctx.close()
        await browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=1))
    with open(os.path.join(VERIFY, "hwp_check_%s.json" % MODE), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("ISSUES:", len(issues), "PAGEERRORS:", len(errors))
    sys.exit(1 if (issues or errors) else 0)

asyncio.run(main())
