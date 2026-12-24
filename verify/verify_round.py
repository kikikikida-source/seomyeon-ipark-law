# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — 헤더 IPARK 로고 라운드 조정 라이브 검증
사용: python3 verify/verify_round.py [local|live]
검증: 390×844 홈 라이트·다크 헤더 로고 라운드(9px, 카테고리 타일 16/52=30.8% 비율),
      overflow: hidden·흰 타일·헤어라인 링, pageerror 0 · 가로 넘침 0
증빙: verify/round-1-home-light.png, verify/round-2-home-dark.png, verify/round_check_{mode}.json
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

LOGO_JS = """(() => {
  const img = document.querySelector('.brand-ic');
  if (!img) return null;
  const cs = getComputedStyle(img); const r = img.getBoundingClientRect();
  const tile = document.querySelector('.lawcard .lc-ic');
  const tcs = tile ? getComputedStyle(tile) : null;
  const tr = tile ? tile.getBoundingClientRect() : null;
  return { src: img.currentSrc || img.src, complete: img.complete, nw: img.naturalWidth, nh: img.naturalHeight,
           w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10,
           radius: cs.borderRadius, overflow: cs.overflow, padding: cs.padding,
           bg: cs.backgroundColor, shadow: cs.boxShadow,
           tile: tile ? { w: Math.round(tr.width*10)/10, h: Math.round(tr.height*10)/10, radius: tcs.borderRadius } : null };
})()"""

# 실제 렌더 스크린샷 픽셀로 둥근 모서리·흰 타일을 확인한다(아래 PIL 샘플).
RECT_JS = """(() => {
  const img = document.querySelector('.brand-ic');
  const r = img.getBoundingClientRect();
  const hdr = getComputedStyle(document.getElementById('topbar')).backgroundColor;
  return { x: r.left, y: r.top, w: r.width, h: r.height, hdrBg: hdr };
})()"""

def sample_logo_pixels(png_path, rect, dsf):
    from PIL import Image
    im = Image.open(png_path).convert("RGB")
    def px(cx, cy):
        return list(im.getpixel((int(round((rect["x"] + cx) * dsf)), int(round((rect["y"] + cy) * dsf)))))
    # 바깥 모서리(라운드 밖) / 변 중앙(라운드 안) / 중앙 흰 바탕
    return {"corner_tl": px(0.6, 0.6), "corner_br": px(rect["w"] - 0.6, rect["h"] - 0.6),
            "edge_mid_left": px(1.0, rect["h"] / 2), "edge_mid_top": px(rect["w"] / 2, 1.0),
            "center": px(rect["w"] / 2, rect["h"] / 2)}

async def main():
    issues, errors, report = [], [], {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                        user_agent=UA, locale="ko-KR", color_scheme="light")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        await page.goto(BASE + "?cb=round", wait_until="load")
        await page.wait_for_function("window.__smipLawApp && document.querySelector('#homeBody .lawgrid, #homeBody .lawcard')", timeout=15000)
        await page.wait_for_timeout(500)

        # ── 1. 라이트 홈 ──
        logo = await page.evaluate(LOGO_JS)
        report["logo_light"] = logo
        if not logo or not logo["complete"] or logo["nw"] < 64:
            issues.append("header logo failed to load: %r" % (logo,))
        elif abs(logo["w"] - 29) > 0.6 or abs(logo["h"] - 29) > 0.6:
            issues.append("header logo not 29x29: %r" % (logo,))
        if not logo or logo["radius"] != "9px" or logo["overflow"] != "hidden":
            issues.append("logo radius/overflow unexpected: %r" % (logo,))
        ratio_logo = 9.0 / 29.0
        ratio_tile = None
        if logo and logo.get("tile"):
            ratio_tile = float(logo["tile"]["radius"].replace("px", "")) / logo["tile"]["w"]
            report["radius_ratio"] = {"logo": round(ratio_logo, 4), "category_tile": round(ratio_tile, 4)}
            if abs(ratio_logo - ratio_tile) > 0.03:
                issues.append("radius ratio mismatch: %r vs %r" % (ratio_logo, ratio_tile))
        ov = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        report["overflow_light"] = ov
        if ov["sw"] > ov["vw"] + 1: issues.append("light overflow %r" % (ov,))
        rect = await page.evaluate(RECT_JS)
        report["logo_rect"] = rect
        shot1 = os.path.join(VERIFY, "round-1-home-light.png")
        await page.screenshot(path=shot1)
        px = sample_logo_pixels(shot1, rect, 2)
        report["logo_pixels_light"] = px
        hdr_rgb = [int(v) for v in rect["hdrBg"].replace("rgba(", "").replace("rgb(", "").replace(")", "").split(",")[:3]]
        if max(abs(px["corner_tl"][i] - hdr_rgb[i]) for i in range(3)) < 4 and px["corner_tl"] == [255, 255, 255]:
            issues.append("logo corner not rounded (white reaches corner): %r" % (px["corner_tl"],))
        if px["corner_tl"] == [255, 255, 255] or px["corner_br"] == [255, 255, 255]:
            issues.append("logo corner white outside radius: %r" % (px,))
        if px["center"] != [255, 255, 255]:
            issues.append("logo tile not white inside: %r" % (px["center"],))
        if px["edge_mid_left"] != [255, 255, 255] or px["edge_mid_top"] != [255, 255, 255]:
            issues.append("logo tile edge mid not white: %r" % (px,))

        # ── 2. 다크 홈 ──
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(500)
        report["theme"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        if report["theme"] != "dark":
            issues.append("dark theme toggle failed: %r" % (report["theme"],))
        logo_d = await page.evaluate(LOGO_JS)
        report["logo_dark"] = logo_d
        if not logo_d or logo_d["radius"] != "9px" or logo_d["overflow"] != "hidden":
            issues.append("dark logo radius/overflow unexpected: %r" % (logo_d,))
        ov_d = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        report["overflow_dark"] = ov_d
        if ov_d["sw"] > ov_d["vw"] + 1: issues.append("dark overflow %r" % (ov_d,))
        rect_d = await page.evaluate(RECT_JS)
        shot2 = os.path.join(VERIFY, "round-2-home-dark.png")
        await page.screenshot(path=shot2)
        px_d = sample_logo_pixels(shot2, rect_d, 2)
        report["logo_pixels_dark"] = px_d
        if px_d["corner_tl"] == [255, 255, 255] or px_d["corner_br"] == [255, 255, 255]:
            issues.append("dark logo corner white outside radius: %r" % (px_d,))
        if px_d["center"] != [255, 255, 255]:
            issues.append("dark logo tile not white inside: %r" % (px_d["center"],))

        report["pageerrors"] = errors
        report["issues"] = issues
        await browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=1))
    with open(os.path.join(VERIFY, "round_check_%s.json" % MODE), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("ISSUES:", len(issues), "PAGEERRORS:", len(errors))
    sys.exit(1 if (issues or errors) else 0)

asyncio.run(main())
