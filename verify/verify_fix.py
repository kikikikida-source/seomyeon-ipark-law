# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — IPARK 로고·질문 말줄임 수정 라이브 검증
사용: python3 verify/verify_fix.py [local|live]
검증: 정사각 IPARK 로고(라이트·다크 헤더), 대조 카드 Q. 전문 표시(53항목 전수),
      pageerror 0 · 가로 넘침 0 · 증빙 verify/fix-1~3-*.png
"""
import asyncio, os, sys, json, threading, functools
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

Q_FULL = "장기수선충당금을 일반 수선이나 다른 용도로 쓸 수 있나?"

LOGO_JS = """(() => {
  const img = document.querySelector('.brand-ic');
  if (!img) return null;
  const cs = getComputedStyle(img); const r = img.getBoundingClientRect();
  return { src: img.currentSrc || img.src, complete: img.complete, nw: img.naturalWidth, nh: img.naturalHeight,
           w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10, radius: cs.borderRadius,
           bg: cs.backgroundColor, shadow: cs.boxShadow, bgColorAtEdge: cs.backgroundColor };
})()"""

Q_JS = """(el) => {
  const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
  return { text: el.innerText, clamp: cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp') || 'none',
           display: cs.display, overflow: cs.overflow, whiteSpace: cs.whiteSpace,
           sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight,
           clipped: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1, h: Math.round(r.height) };
}"""

async def main():
    issues, errors, report = [], [], {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                        user_agent=UA, locale="ko-KR", color_scheme="light")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        async def go(url):
            await page.goto(url, wait_until="load")
            await page.wait_for_function("window.__smipLawApp && document.querySelector('#homeBody .lawgrid, #checksBody .chk, #detailBody .dt')", timeout=15000)
            await page.wait_for_timeout(450)

        # ── 1. 라이트 홈: 헤더 IPARK 로고 ──
        await go(BASE + "?cb=fix1")
        logo = await page.evaluate(LOGO_JS)
        report["logo_light"] = logo
        if not logo or not logo["complete"] or logo["nw"] < 64:
            issues.append("header logo failed to load: %r" % (logo,))
        elif abs(logo["w"] - 29) > 0.6 or abs(logo["h"] - 29) > 0.6:
            issues.append("header logo not 29x29: %r" % (logo,))
        ov = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        report["overflow_light"] = ov
        if ov["sw"] > ov["vw"] + 1: issues.append("light overflow %r" % (ov,))
        await page.screenshot(path=os.path.join(VERIFY, "fix-1-header-ipark-light.png"))

        # ── 2. 대조·판례: 장기수선충당금 용도 외 사용 금지 전문 ──
        await go(BASE + "?chk=chk-longterm-fund-use&cb=fix2")
        card = page.locator("#checksBody .chk#chk-chk-longterm-fund-use")
        if not (await card.count()):
            card = page.locator('#checksBody .chk[data-chk="chk-longterm-fund-use"]')
        opened = await card.evaluate("el => el.classList.contains('open')")
        if not opened:
            await card.locator(".chk-head").first.click()
            await page.wait_for_timeout(450)
        q = await card.locator(".chk-one").evaluate(Q_JS)
        report["check_longterm_q"] = q
        if q["text"].strip() != "Q. " + Q_FULL and Q_FULL not in q["text"]:
            issues.append("Q text mismatch: %r" % (q["text"],))
        if q["clipped"]:
            issues.append("Q still clipped: %r" % (q,))
        if q["clamp"] not in ("none", ""):
            issues.append("line-clamp still set: %r" % (q["clamp"],))
        await card.evaluate("el => { const r = el.getBoundingClientRect(); window.scrollBy(0, r.top - 70); }")
        await page.wait_for_timeout(300)
        await page.screenshot(path=os.path.join(VERIFY, "fix-2-check-q-expanded.png"))

        # 모든 대조 카드 Q. 전수 확인
        await page.locator('.dbtn[data-tab="checks"]').click()
        await page.wait_for_timeout(500)
        allq = await page.locator("#checksBody .chk .chk-one").evaluate_all(
            "(els) => els.map(el => ({ t: el.innerText.slice(0, 40), clipped: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1, clamp: getComputedStyle(el).webkitLineClamp || 'none', h: Math.round(el.getBoundingClientRect().height) }))")
        report["all_check_q"] = {"n": len(allq), "clipped": [x for x in allq if x["clipped"]], "clamped": [x for x in allq if x["clamp"] not in ("none", "")], "maxH": max(x["h"] for x in allq)}
        if report["all_check_q"]["clipped"] or report["all_check_q"]["clamped"]:
            issues.append("some check Q clipped: %r" % (report["all_check_q"],))
        ov = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        report["overflow_checks"] = ov
        if ov["sw"] > ov["vw"] + 1: issues.append("checks overflow %r" % (ov,))

        # ── 3. 다크 모드 헤더 ──
        await page.locator('.dbtn[data-tab="home"]').click()
        await page.wait_for_timeout(300)
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(450)
        report["theme"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        logo_d = await page.evaluate(LOGO_JS)
        report["logo_dark"] = logo_d
        if not logo_d or not logo_d["complete"] or logo_d["nw"] < 64:
            issues.append("dark header logo failed: %r" % (logo_d,))
        ov = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        report["overflow_dark"] = ov
        if ov["sw"] > ov["vw"] + 1: issues.append("dark overflow %r" % (ov,))
        await page.screenshot(path=os.path.join(VERIFY, "fix-3-dark-header.png"))
        # 원복
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(250)

        # 헤더 로고 실물 픽셀 확인(흰 바탕 정사각형인지)
        logo_px = await page.evaluate("""async () => {
          const img = document.querySelector('.brand-ic');
          const c = document.createElement('canvas'); c.width = 64; c.height = 64;
          const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 64);
          const d = x.getImageData(0, 0, 64, 64).data;
          const px = (a, b) => { const i = (b * 64 + a) * 4; return [d[i], d[i+1], d[i+2]]; };
          let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) dark++;
          return { corner: px(1, 1), corner2: px(62, 62), centerRow: px(32, 30), darkRatio: dark / (64 * 64) };
        }""")
        report["logo_pixels"] = logo_px
        if logo_px["corner"] != [255, 255, 255] or logo_px["corner2"] != [255, 255, 255]:
            issues.append("logo background not pure white: %r" % (logo_px,))
        if logo_px["darkRatio"] < 0.04:
            issues.append("logo wordmark not visible: %r" % (logo_px,))

        report["pageerrors"] = errors
        report["issues"] = issues
        await browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=1))
    with open(os.path.join(VERIFY, "fix_check_%s.json" % MODE), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("ISSUES:", len(issues), "PAGEERRORS:", len(errors))

asyncio.run(main())
