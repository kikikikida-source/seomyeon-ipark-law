# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — 라이브/로컬 Playwright 검증
사용: python3 verify/check_smip.py [local|live]
검증: pageerror 0 · 가로 넘침 0 · 최소 글자 11px · 주요 터치 영역 44px · 5탭 이동 · 조문 이동 ·
      인라인 조문 링크 · 대조 체크·판례 카드 · 회의 검토 예시 3종 · 딥링크 · 뒤로가기 · 다크모드 ·
      390×844 / 360×800 · 증빙 스크린샷 verify/evidence-*.png
"""
import asyncio, os, sys, json, threading, functools
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/libs/root/usr/lib/x86_64-linux-gnu:/workspace/libs/usr/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
ROOT = "/workspace/seomyeon-ipark-law"
VERIFY = os.path.join(ROOT, "verify")
os.makedirs(VERIFY, exist_ok=True)
UA = "Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = None
if MODE == "local":
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = "http://127.0.0.1:%d/" % srv.server_address[1]
else:
    BASE = "https://kikikikida-source.github.io/seomyeon-ipark-law/"

METRICS_JS = """(() => {
  const visEl = (el) => { if (el.closest('[hidden]')) return false; const cs = getComputedStyle(el); if (cs.display==='none' || cs.visibility==='hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const doc = document.documentElement;
  const overflow = { docSw: doc.scrollWidth, bodySw: document.body.scrollWidth, vw: window.innerWidth, bad: doc.scrollWidth > window.innerWidth + 1 };
  const smallFonts = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue;
    const el = n.parentElement; if (!el) continue;
    if (el.closest('[hidden]') || el.closest('script,style,noscript')) continue;
    const cs = getComputedStyle(el); if (cs.display==='none' || cs.visibility==='hidden' || parseFloat(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 10.95) smallFonts.push({ fs: Math.round(fs*100)/100, t: n.nodeValue.trim().slice(0, 22), cls: String(el.className).slice(0, 30) });
  }
  const smallTaps = [];
  [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=tab]')].filter(visEl).forEach(el => {
    if (el.closest('.dock') && el.getBoundingClientRect().height >= 44) return;
    const r = el.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) smallTaps.push({ w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10, t: (el.innerText || el.getAttribute('aria-label') || el.id || '').replace(/\\s+/g,' ').trim().slice(0, 22), cls: String(el.className).slice(0, 34) });
  });
  return { overflow, smallFonts: smallFonts.slice(0, 20), smallFontN: smallFonts.length, smallTaps: smallTaps.slice(0, 20), smallTapN: smallTaps.length };
})()"""

async def metrics(page, label, issues):
    m = await page.evaluate(METRICS_JS)
    r = {"label": label, "overflow": m["overflow"], "smallFontN": m["smallFontN"], "smallTapN": m["smallTapN"], "smallFonts": m["smallFonts"][:6], "smallTaps": m["smallTaps"][:6]}
    if m["overflow"]["bad"]:
        issues.append(f"{label}: horizontal overflow docSw={m['overflow']['docSw']} vw={m['overflow']['vw']}")
    if m["smallFontN"]:
        issues.append(f"{label}: {m['smallFontN']} small fonts e.g. {m['smallFonts'][:3]}")
    if m["smallTapN"]:
        issues.append(f"{label}: {m['smallTapN']} small touch targets e.g. {m['smallTaps'][:4]}")
    return r

async def main():
    issues, errors, report = [], [], {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, user_agent=UA, locale="ko-KR", color_scheme="light")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        async def go(url):
            await page.goto(url, wait_until="load")
            try:
                await page.wait_for_function("window.__smipLawApp && document.querySelector('.lawgrid, #detailBody .dt, #checksBody .chk, #bylawBody .list, #lawsBody .list, #reviewBody .rv-box')", timeout=8000)
            except Exception as e:
                print('GO_WAIT_FAIL', url, 'current', page.url, 'errors', errors[-3:])
            try:
                await page.wait_for_selector("#homeBody .lawgrid, #detailBody .dt, #checksBody .chk, #bylawBody .list, #lawsBody .list, #reviewBody .rv-box", timeout=12000)
            except Exception:
                pass
            await page.wait_for_timeout(350)

        # ── 1. 390 light home ─────────────────────
        await go(BASE + "?cb=smip")
        report["home_lawcards"] = await page.locator("#homeBody .lawcard").count()
        report["home_cta"] = await page.locator("#homeBody .review-cta").count()
        await page.screenshot(path=os.path.join(VERIFY, "evidence-1-home-light.png"))
        r = [await metrics(page, "390 home light", issues)]

        # ── 2. 검색: 장기수선충당금 / 공동주택관리법 29조 jump ──
        await page.fill("#q", "장기수선충당금")
        await page.wait_for_timeout(350)
        report["search_ltf"] = {"arts": await page.locator("#homeBody .art").count(), "chks": await page.locator("#homeBody .res-chk").count(), "faq": await page.locator("#homeBody .qc-item[data-faq-cat]").count()}
        await page.fill("#q", "공동주택관리법 29조")
        await page.wait_for_timeout(350)
        report["jumpcard"] = await page.locator("#homeBody .jumpcard").count()
        if report["jumpcard"]:
            await page.locator("#homeBody .jumpcard").first.click()
            await page.wait_for_timeout(500)
            report["jumpcard_detail"] = await page.locator("#detailBody .dt-kicker").inner_text()
            await page.locator("[data-dt-back]").click()
            await page.wait_for_timeout(400)
        # clear search
        await page.locator("#qClear").click()
        await page.wait_for_timeout(300)
        # FAQ accordion
        await page.locator("[data-faq-toggle]").first.click()
        await page.wait_for_timeout(300)
        report["faq_items"] = await page.locator("#faqList .qc-item[data-faq-cat]").count()
        await page.locator("[data-faq-cat-filter]").nth(2).click()
        await page.wait_for_timeout(200)
        await page.locator("[data-faq-toggle]").first.click()
        await page.wait_for_timeout(200)

        # ── 3. 관리규약 탭 + 조문 + 인라인 링크 ─────
        await page.locator('.dbtn[data-tab="bylaw"]').click()
        await page.wait_for_timeout(400)
        report["bylaw_arts"] = await page.locator("#bylawBody .art").count()
        r.append(await metrics(page, "390 bylaw", issues))
        # open 제20조 (해임) via jump sheet number input for test
        await page.locator('[data-jump-open="b"]').first.click()
        await page.wait_for_timeout(350)
        await page.fill("#jumpNo", "20")
        await page.locator("[data-jump-no]").click()
        await page.wait_for_timeout(600)
        report["b20_after_jump_scroll"] = await page.evaluate("document.querySelector('#bylawBody [data-doc=\"b20\"]') ? Math.round(document.querySelector('#bylawBody [data-doc=\"b20\"]').getBoundingClientRect().top) : null")
        await page.locator('#bylawBody [data-doc="b20"]').click()
        await page.wait_for_timeout(500)
        report["detail_b20_title"] = await page.locator("#detailBody .dt-title").inner_text()
        r.append(await metrics(page, "390 detail b20", issues))
        # inline reflink
        nref = await page.locator("#detailBody .reflink").count()
        report["b20_reflinks"] = nref
        if nref:
            target = await page.locator("#detailBody .reflink").first.get_attribute("data-doc")
            await page.locator("#detailBody .reflink").first.click()
            await page.wait_for_timeout(500)
            report["reflink_nav"] = {"from": "b20", "to": target, "title": await page.locator("#detailBody .dt-title").inner_text()}
        report["b20_related_checks"] = await page.locator("#detailBody .relchip.chkchip").count()
        await page.screenshot(path=os.path.join(VERIFY, "evidence-2-bylaw-article.png"))
        # back button
        await page.locator("[data-dt-back]").click()
        await page.wait_for_timeout(450)
        report["back_to_bylaw_visible"] = await page.locator("#view-bylaw").is_visible()

        # ── 4. 법령·준칙 탭 ────────────────────────
        await page.locator('.dbtn[data-tab="laws"]').click()
        await page.wait_for_timeout(400)
        report["laws_all_arts"] = await page.locator("#lawsBody .art").count()
        for cat in ["l", "d", "j", "g"]:
            await page.locator(f'[data-law-cat="{cat}"]').click()
            await page.wait_for_timeout(300)
            report["laws_" + cat] = await page.locator("#lawsBody .art").count()
            r.append(await metrics(page, "390 laws " + cat, issues))
        await page.locator('[data-law-cat="l"]').click()
        await page.wait_for_timeout(300)
        await page.locator('#lawsBody .art[data-doc="l29"]').click()
        await page.wait_for_timeout(500)
        report["detail_l29_title"] = await page.locator("#detailBody .dt-title").inner_text()
        await page.locator("[data-dt-back]").click()
        await page.wait_for_timeout(400)

        # ── 5. 대조·판례 탭 ────────────────────────
        await page.locator('.dbtn[data-tab="checks"]').click()
        await page.wait_for_timeout(450)
        report["checks_cards"] = await page.locator("#checksBody .chk").count()
        r.append(await metrics(page, "390 checks", issues))
        # verdict filter
        await page.locator('[data-chk-verdict="위배 위험"]').click()
        await page.wait_for_timeout(300)
        report["checks_verdict_filter"] = await page.locator("#checksBody .chk").count()
        await page.locator('[data-chk-verdict="전체"]').click()
        await page.wait_for_timeout(300)
        # expand a check
        await page.locator('#checksBody .chk .chk-head').first.click()
        await page.wait_for_timeout(400)
        report["check_open_body"] = await page.locator("#checksBody .chk.open .chk-body").count()
        report["check_analysis_l4"] = await page.locator("#checksBody .chk.open .l4").count()
        report["check_refchips"] = await page.locator("#checksBody .chk.open .refchips .refchip").count()
        # prec tab
        await page.locator('[data-seg="prec"]').click()
        await page.wait_for_timeout(400)
        report["prec_cards"] = await page.locator("#checksBody .case").count()
        await page.locator('#checksBody .case .case-head').first.click()
        await page.wait_for_timeout(400)
        report["prec_open_body"] = await page.locator("#checksBody .case.open .chk-body").count()
        await page.screenshot(path=os.path.join(VERIFY, "evidence-3-compare-precedent.png"))
        r.append(await metrics(page, "390 prec open", issues))
        # case deep link chip → check
        await page.locator("#checksBody .case.open [data-check]").first.click()
        await page.wait_for_timeout(500)
        report["case_to_check_seg"] = await page.locator('[data-seg="check"][aria-selected="true"]').count()

        # ── 6. 회의 검토 ──────────────────────────
        await page.locator('.dbtn[data-tab="review"]').click()
        await page.wait_for_timeout(400)
        r.append(await metrics(page, "390 review empty", issues))
        review_res = []
        for i in range(3):
            await page.locator(f'[data-sample="{i}"]').click()
            await page.wait_for_timeout(300)
            await page.locator("[data-review-run]").click()
            await page.wait_for_timeout(500)
            d = {
                "sample": i + 1,
                "findings": await page.locator(".rv-find").count(),
                "potential": await page.locator(".rv-pot").count(),
                "nums": await page.locator(".rvs-nums").inner_text(),
                "lead": await page.locator(".rvs-lead").inner_text(),
                "refchips": await page.locator(".rv-find .refchip").count(),
                "verdicts": await page.locator(".rv-find .rvf-top .vbadge").all_inner_texts(),
            }
            review_res.append(d)
            if i == 0:
                # expand first finding fold, verify 4-part analysis & precedents
                await page.locator(".rv-find .rvf-more").first.click()
                await page.wait_for_timeout(350)
                d["fold_blocks"] = await page.locator(".rv-find.open .blk").count()
                d["fold_precs"] = await page.locator(".rv-find.open .prow").count()
                d["fold_law_bullets"] = await page.locator(".rv-find.open .blk li").count()
                await page.evaluate("document.querySelector('.rv-sumcard').scrollIntoView({block:'start'}); window.scrollBy(0,-64)")
                await page.wait_for_timeout(250)
                await page.screenshot(path=os.path.join(VERIFY, "evidence-4-review-result.png"), full_page=False)
                r.append(await metrics(page, "390 review result", issues))
                # click refchip jumps to article
                await page.locator(".rv-find .refchip").first.click()
                await page.wait_for_timeout(500)
                d["refchip_nav"] = await page.locator("#detailBody .dt-kicker").inner_text()
                await page.locator("[data-dt-back]").click()
                await page.wait_for_timeout(450)
                d["back_to_review"] = await page.locator("#view-review").is_visible()
                # re-run after coming back: result preserved?
                d["result_preserved"] = await page.locator(".rv-find").count()
        report["review"] = review_res

        # ── 7. 다크모드 ───────────────────────────
        await page.locator('.dbtn[data-tab="home"]').click()
        await page.wait_for_timeout(300)
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(400)
        report["theme_dark"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        await page.fill("#q", "장기수선충당금")
        await page.wait_for_timeout(400)
        await page.screenshot(path=os.path.join(VERIFY, "evidence-5-dark-mode.png"))
        r.append(await metrics(page, "390 home dark search", issues))
        await page.reload(wait_until="load")
        await page.wait_for_timeout(900)
        report["theme_persist_after_reload"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(300)

        # ── 8. 딥링크 ─────────────────────────────
        await go(BASE + "?doc=b58")
        report["deeplink_doc"] = await page.locator("#detailBody .dt-title").inner_text()
        await go(BASE + "?chk=chk-rep-dismiss")
        report["deeplink_chk"] = {"open": await page.locator("#checksBody .chk.open").count(), "id": await page.locator("#checksBody .chk.open").first.get_attribute("data-chk") if await page.locator("#checksBody .chk.open").count() else None}
        await go(BASE + "?case=p-2013do14777")
        report["deeplink_case"] = {"open": await page.locator("#checksBody .case.open").count()}
        await go(BASE + "?tab=review")
        report["deeplink_tab"] = await page.locator("#view-review").is_visible()

        # ── 9. 360×800 ────────────────────────────
        await page.set_viewport_size({"width": 360, "height": 800})
        await go(BASE + "?cb=smip360")
        r360 = [await metrics(page, "360 home light", issues)]
        await page.screenshot(path=os.path.join(VERIFY, "360-home-light.png"))
        await page.locator('.dbtn[data-tab="checks"]').click(); await page.wait_for_timeout(400)
        await page.locator('[data-seg="prec"]').click(); await page.wait_for_timeout(400)
        r360.append(await metrics(page, "360 prec", issues))
        await page.locator('.dbtn[data-tab="review"]').click(); await page.wait_for_timeout(350)
        await page.locator('[data-sample="1"]').click(); await page.wait_for_timeout(250)
        await page.locator("[data-review-run]").click(); await page.wait_for_timeout(450)
        r360.append(await metrics(page, "360 review result", issues))
        await page.screenshot(path=os.path.join(VERIFY, "360-review-result.png"))
        await page.locator('.dbtn[data-tab="bylaw"]').click(); await page.wait_for_timeout(350)
        r360.append(await metrics(page, "360 bylaw", issues))
        # dark 360
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(300)
        await page.locator('.dbtn[data-tab="home"]').click(); await page.wait_for_timeout(350)
        r360.append(await metrics(page, "360 home dark", issues))
        await page.locator("#themeBtn").click(); await page.wait_for_timeout(200)

        report["metrics"] = r + r360
        report["pageerrors"] = errors
        await browser.close()

    report["issues"] = issues
    print(json.dumps(report, ensure_ascii=False, indent=1))
    with open(os.path.join(VERIFY, "check_%s.json" % MODE), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("ISSUES:", len(issues), "PAGEERRORS:", len(errors))

asyncio.run(main())
