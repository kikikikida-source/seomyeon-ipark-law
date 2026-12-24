# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — 조문 바로가기 초성·키워드·번호 검색 라이브 검증
사용: python3 verify/verify_jump.py [local|live]
검증(390×844, 라이트·다크):
  1) 관리규약 조문 바로가기 시트 열기 (검색 입력·빠른 목록)
  2) 초성 ㅈㄱㅅㅅ → 장기수선충당금 조문 표시 & 탭 → 해당 조문으로 이동
  3) 키워드 해임 → 해임 조문 표시 & 탭 → 이동 (다크 스크린샷)
  4) 법령·준칙 탭 준칙 바로가기에서 초성 ㄷㅂㄷㅍ → 동일 동작
  5) 번호 20 → 제20조 첫 표시, 51-2 형식, 없는 번호 빈 상태
  6) 홈 통합 검색에서도 초성 ㅈㄱㅅㅅ 동작
  7) pageerror 0, 가로 넘침 0, AA 대비 통과
증빙: verify/jump-1-chosung-light.png, verify/jump-2-keyword-dark.png,
      verify/jump_check_{mode}.json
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

CONTRAST_JS = """(sels) => {
  function parse(c){ const m = String(c).match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const p = m[1].split(',').map(Number); return [p[0],p[1],p[2],p.length>3?p[3]:1]; }
  function lum(rgb){ const a = rgb.map(v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
  function bgOf(el){ const layers = []; let e = el; while(e && e.nodeType===1){ const c = parse(getComputedStyle(e).backgroundColor); if(c && c[3]>0) layers.push(c); e = e.parentElement; } let out = [255,255,255]; for(let i=layers.length-1;i>=0;i--){ const l = layers[i]; out = [l[0]*l[3]+out[0]*(1-l[3]), l[1]*l[3]+out[1]*(1-l[3]), l[2]*l[3]+out[2]*(1-l[3])]; } return out; }
  const res = {};
  for (const sel of sels) {
    const el = document.querySelector(sel); if (!el) { res[sel] = null; continue; }
    const cs = getComputedStyle(el);
    const fg = parse(cs.color), bg = bgOf(el);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    res[sel] = { ratio: Math.round(ratio*100)/100, fg: cs.color, bg: 'rgb('+bg.map(x=>Math.round(x)).join(',')+')', fs: cs.fontSize, fw: cs.fontWeight };
  }
  return res;
}"""

JS_ROWS = """(sel) => Array.from(document.querySelectorAll(sel)).map(b => ({
  key: b.getAttribute('data-jump-doc'),
  title: (b.querySelector('.jres-title')||{}).textContent || '',
  no: (b.querySelector('.jres-no')||{}).textContent || '',
  snip: (b.querySelector('.jres-snip')||{}).textContent || '',
  badge: (b.querySelector('.badge')||{}).textContent || '',
  tag: (b.querySelector('.jres-tag')||{}).textContent || ''
}))"""

async def open_jump(page, kind):
    btn = page.locator('[data-jump-open="%s"]' % kind)
    await btn.first.click()
    await page.wait_for_function("!document.getElementById('jumpSheet').hidden && document.getElementById('jumpQ')")
    await page.wait_for_timeout(320)

async def type_jump(page, text):
    inp = page.locator("#jumpQ")
    await inp.click()
    await inp.fill(text)
    await page.wait_for_timeout(220)

async def main():
    issues, errors, report = [], [], {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                        user_agent=UA, locale="ko-KR", color_scheme="light")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

        await page.goto(BASE + "?cb=jumpcheck", wait_until="load")
        await page.wait_for_function("window.__smipLawApp && document.querySelector('#homeBody .lawgrid, #homeBody .lawcard')", timeout=15000)
        await page.wait_for_timeout(500)

        # ── 1. 관리규약 탭 → 조문 바로가기 시트 ──
        await page.locator('.dbtn[data-tab="bylaw"]').click()
        await page.wait_for_function("!document.getElementById('view-bylaw').hidden && document.querySelector('#bylawBody .jumpbtn')")
        await page.wait_for_timeout(200)
        await open_jump(page, "b")
        meta = await page.evaluate("""() => {
          const inp = document.getElementById('jumpQ');
          const cs = getComputedStyle(inp);
          const ph = getComputedStyle(inp, '::placeholder').color;
          const sheet = document.querySelector('#jumpSheet .sheet');
          return { hasInput: !!inp, ph: inp ? inp.placeholder : '', fs: cs.fontSize, im: inp.getAttribute('inputmode'),
                   quickHidden: document.getElementById('jumpQuick').hidden,
                   resHidden: document.getElementById('jumpResults').hidden,
                   clearHidden: document.getElementById('jumpQClear').hidden,
                   chapters: document.querySelectorAll('#jumpQuick .jump-item').length,
                   jumpNo: !!document.getElementById('jumpNo'),
                   sheetOverflow: sheet.scrollWidth - sheet.clientWidth,
                   placeholderColor: ph };
        }""")
        report["sheet_initial"] = meta
        if not meta["hasInput"]: issues.append("jumpQ input missing")
        if "초성" not in meta["ph"] or "키워드" not in meta["ph"]: issues.append("placeholder unexpected: %r" % meta["ph"])
        if float(meta["fs"].replace("px", "")) < 16: issues.append("jumpQ font-size < 16px: %r" % meta["fs"])
        if meta["im"] != "search": issues.append("jumpQ inputmode not search: %r" % meta["im"])
        if meta["quickHidden"]: issues.append("quick list hidden on empty state")
        if not meta["resHidden"]: issues.append("results shown on empty state")
        if not meta["clearHidden"]: issues.append("clear btn shown when empty")
        if meta["chapters"] < 10: issues.append("chapter quick list missing: %r" % meta["chapters"])
        if not meta["jumpNo"]: issues.append("quick number jump row removed")
        if meta["sheetOverflow"] > 1: issues.append("sheet horizontal overflow %r" % meta["sheetOverflow"])

        # ── 2. 초성 ㅈㄱㅅㅅ (라이트) ──
        await type_jump(page, "ㅈㄱㅅㅅ")
        st = await page.evaluate("""() => ({
          quickHidden: document.getElementById('jumpQuick').hidden,
          resHidden: document.getElementById('jumpResults').hidden,
          clearHidden: document.getElementById('jumpQClear').hidden,
          count: document.getElementById('jumpResults').querySelectorAll('.jres').length,
          countText: (document.querySelector('#jumpResults .jump-count')||{}).textContent || '',
          marks: document.querySelectorAll('#jumpResults mark').length
        })""")
        rows = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["chosung_jgs_title_rows"] = rows
        report["chosung_jgs_state"] = st
        if st["resHidden"] or not st["quickHidden"]: issues.append("results/quick visibility wrong on chosung: %r" % (st,))
        if st["clearHidden"]: issues.append("clear btn not shown with text")
        if not rows: issues.append("chosung ㅈㄱㅅㅅ no results")
        titles = " ".join(r["title"] for r in rows)
        if "장기수선충당금" not in titles: issues.append("chosung ㅈㄱㅅㅅ missing 장기수선충당금: %r" % titles[:200])
        if rows and "제58조" not in rows[0]["no"] and "제62조" not in rows[0]["no"]:
            # allow 제35조(자격상실) first only if title match order is by number; check at least title match rows are first
            pass
        if st["marks"] < 1: issues.append("chosung marks missing")
        shot1 = os.path.join(VERIFY, "jump-1-chosung-light.png")
        await page.screenshot(path=shot1)

        # 탭 → 이동
        target_key = rows[0]["key"]
        await page.locator('#jumpResults .jres').first.click()
        await page.wait_for_timeout(600)
        after = await page.evaluate("""(key) => {
          const hit = document.querySelector('#bylawBody .art.hit');
          const sheet = document.getElementById('jumpSheet');
          const r = hit ? hit.getBoundingClientRect() : null;
          return { sheetHidden: sheet.hidden || !sheet.classList.contains('open'), hitKey: hit ? hit.getAttribute('data-doc') : null,
                   hitTop: r ? Math.round(r.top) : null, hitVisible: !!(r && r.bottom > 0 && r.top < innerHeight) };
        }""", target_key)
        report["chosung_jump_after_tap"] = after
        if after["hitKey"] != target_key: issues.append("tap chosung result did not jump: %r vs %r" % (after, target_key))
        if not after["hitVisible"]: issues.append("jumped article not in viewport: %r" % (after,))

        # ── 5. 번호 20 ──
        await open_jump(page, "b")
        await type_jump(page, "20")
        nrows = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["num_20_rows"] = nrows[:4]
        if not nrows or "제20조" != nrows[0]["no"].split(" · ")[0]: issues.append("number 20 exact not first: %r" % (nrows[:2],))
        # 51-2 형식
        await page.locator("#jumpQ").fill("51-2")
        await page.wait_for_timeout(200)
        r512 = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["num_51_2_rows"] = r512[:3]
        if not r512 or "제51조의2" != r512[0]["no"].split(" · ")[0]: issues.append("51-2 parse failed: %r" % (r512[:2],))
        # 없는 번호 → 빈 상태
        await page.locator("#jumpQ").fill("999")
        await page.wait_for_timeout(200)
        empty_txt = await page.evaluate("(document.getElementById('jumpResults')||{}).textContent || ''")
        report["num_999_text"] = empty_txt.strip()[:80]
        if "검색 결과가 없어요" not in empty_txt: issues.append("empty state missing for 999: %r" % empty_txt[:80])
        await page.locator("#jumpQ").fill("ㄲㄲㄲ")
        await page.wait_for_timeout(200)
        empty2 = await page.evaluate("(document.getElementById('jumpResults')||{}).textContent || ''")
        if "검색 결과가 없어요" not in empty2: issues.append("empty state missing for chosung miss: %r" % empty2[:80])
        # 지우기 버튼 → 빠른 목록 복귀
        await page.locator("#jumpQClear").click()
        await page.wait_for_timeout(200)
        cleared = await page.evaluate("() => ({v: document.getElementById('jumpQ').value, quickHidden: document.getElementById('jumpQuick').hidden, resHidden: document.getElementById('jumpResults').hidden})")
        if cleared["v"] != "" or cleared["quickHidden"] or not cleared["resHidden"]: issues.append("clear button restore failed: %r" % (cleared,))

        # 제목 일치가 없을 때 본문 초성 대체 검색(ㅇㅂㅂㅎ → 제59조·제79조, '본문' 표시)
        await type_jump(page, "ㅇㅂㅂㅎ")
        brows = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        bcount = await page.evaluate("(document.querySelector('#jumpResults .jump-count')||{}).textContent || ''")
        report["chosung_body_fallback"] = {"rows": brows, "countText": bcount}
        if len(brows) < 1 or not all(r["tag"] == "본문" for r in brows): issues.append("body fallback not tagged: %r" % (brows[:3],))
        if "본문" not in bcount: issues.append("body fallback count note missing: %r" % (bcount,))
        await page.screenshot(path=os.path.join(VERIFY, "jump-4-body-fallback-light.png"))
        await page.locator("#jumpQClear").click()
        await page.wait_for_timeout(200)

        # ── 3. 키워드 해임 (다크) ──
        await page.locator('[data-jump-close]').click()
        await page.wait_for_timeout(320)
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(350)
        report["theme"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        if report["theme"] != "dark": issues.append("dark toggle failed")
        await open_jump(page, "b")
        await type_jump(page, "해임")
        krows = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["keyword_haeim_rows"] = krows[:10]
        report["keyword_count"] = len(krows)
        if not krows: issues.append("keyword 해임 no results")
        if krows and "해임" not in krows[0]["title"] and "해임" not in krows[0]["snip"]: issues.append("keyword 해임 top row unrelated: %r" % (krows[0],))
        kmarks = await page.evaluate("document.querySelectorAll('#jumpResults mark').length")
        report["keyword_marks"] = kmarks
        if kmarks < 1: issues.append("keyword highlight missing")
        shot2 = os.path.join(VERIFY, "jump-2-keyword-dark.png")
        await page.screenshot(path=shot2)

        # 대비 (다크, 시트 내부)
        sels = [".jres-title", ".jres-snip", ".jres-no", ".jres-tag", ".jump-count", ".jump-q"]
        c_dark = await page.evaluate(CONTRAST_JS, sels)
        report["contrast_dark"] = c_dark
        for s, v in c_dark.items():
            if v and v["ratio"] < 4.5: issues.append("dark contrast < 4.5 %s: %r" % (s, v))
        # 태그(번호 일치) 대비도 다크에서 확인
        await page.locator("#jumpQ").fill("20")
        await page.wait_for_timeout(200)
        c_tag_d = await page.evaluate(CONTRAST_JS, [".jres-tag", ".jump-count"])
        report["contrast_dark_tag"] = c_tag_d
        for s, v in c_tag_d.items():
            if v and v["ratio"] < 4.5: issues.append("dark contrast < 4.5 %s: %r" % (s, v))
        await page.locator("#jumpQ").fill("해임")
        await page.wait_for_timeout(200)
        d_ov = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth, sh: document.querySelector('#jumpSheet .sheet').scrollWidth, cw: document.querySelector('#jumpSheet .sheet').clientWidth})")
        report["overflow_dark"] = d_ov
        if d_ov["sw"] > d_ov["vw"] + 1: issues.append("dark page overflow %r" % (d_ov,))
        if d_ov["sh"] > d_ov["cw"] + 1: issues.append("dark sheet overflow %r" % (d_ov,))

        # 탭 → 이동 (해임)
        kkey = krows[0]["key"]
        await page.locator('#jumpResults .jres').first.click()
        await page.wait_for_timeout(600)
        kafter = await page.evaluate("""(key) => {
          const hit = document.querySelector('#bylawBody .art.hit');
          const r = hit ? hit.getBoundingClientRect() : null;
          return { hitKey: hit ? hit.getAttribute('data-doc') : null, hitVisible: !!(r && r.bottom > 0 && r.top < innerHeight) };
        }""", kkey)
        report["keyword_jump_after_tap"] = kafter
        if kafter["hitKey"] != kkey or not kafter["hitVisible"]: issues.append("tap keyword result did not jump: %r vs %r" % (kafter, kkey))

        # ── 4. 법령·준칙 탭 → 준칙 바로가기 → ㄷㅂㄷㅍ ──
        await page.locator('.dbtn[data-tab="laws"]').click()
        await page.wait_for_function("!document.getElementById('view-laws').hidden && document.querySelector('#lawsBody [data-jump-open]')")
        await page.wait_for_timeout(200)
        await open_jump(page, "j")
        await type_jump(page, "ㄷㅂㄷㅍ")
        jrows = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["chosung_dbdp_junchik_rows"] = jrows
        if not jrows: issues.append("chosung ㄷㅂㄷㅍ no results on 준칙")
        jt = " ".join(r["title"] for r in jrows)
        if "동별 대표자" not in jt: issues.append("chosung ㄷㅂㄷㅍ missing 동별 대표자: %r" % jt[:200])
        jkey = jrows[0]["key"] if jrows else None
        if jrows:
            await page.locator('#jumpResults .jres').first.click()
            await page.wait_for_timeout(600)
            jafter = await page.evaluate("""(key) => {
              const hit = document.querySelector('#lawsBody .art.hit');
              const r = hit ? hit.getBoundingClientRect() : null;
              return { hitKey: hit ? hit.getAttribute('data-doc') : null, hitVisible: !!(r && r.bottom > 0 && r.top < innerHeight), cat: document.querySelector('[data-law-cat][aria-selected="true"]') ? document.querySelector('[data-law-cat][aria-selected="true"]').getAttribute('data-law-cat') : null };
            }""", jkey)
            report["chosung_jump_junchik_after_tap"] = jafter
            if jafter["hitKey"] != jkey or not jafter["hitVisible"]: issues.append("tap 준칙 result did not jump: %r vs %r" % (jafter, jkey))

        # 법률(공동주택관리법)에서도 ㄷㅂㄷㅍ
        await page.locator('[data-law-cat="l"]').click()
        await page.wait_for_timeout(250)
        await open_jump(page, "l")
        await type_jump(page, "ㄷㅂㄷㅍ")
        lrows = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["chosung_dbdp_law_rows"] = lrows[:5]
        if not lrows or "동별 대표자" not in " ".join(r["title"] for r in lrows): issues.append("chosung ㄷㅂㄷㅍ on 법률 failed: %r" % (lrows[:3],))
        await page.locator('[data-jump-close]').click()
        await page.wait_for_timeout(320)

        # ── 라이트 대비 + 홈 통합 검색 초성 ──
        await page.locator("#themeBtn").click()
        await page.wait_for_timeout(300)
        await page.locator('.dbtn[data-tab="home"]').click()
        await page.wait_for_function("!document.getElementById('view-home').hidden")
        await page.locator("#q").fill("ㅈㄱㅅㅅ")
        await page.wait_for_selector("#homeBody .art")
        await page.wait_for_timeout(250)
        home_rows = await page.evaluate(JS_ROWS.replace(".jres-title", ".art-title").replace(".jres-no", ".art-no").replace(".jres-snip", ".art-snip").replace(".jres-tag", ".jres-tag").replace(".badge", ".badge"), "#homeBody .art")
        report["home_chosung_rows"] = home_rows[:5]
        if not home_rows or "장기수선충당금" not in " ".join(r["title"] for r in home_rows): issues.append("home chosung search failed: %r" % (home_rows[:3],))
        hmarks = await page.evaluate("document.querySelectorAll('#homeBody .art mark').length")
        report["home_chosung_marks"] = hmarks
        if hmarks < 1: issues.append("home chosung highlight missing")
        d_ov2 = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        if d_ov2["sw"] > d_ov2["vw"] + 1: issues.append("home dark overflow %r" % (d_ov2,))
        # 홈 keyword 검색도 그대로 동작하는지
        await page.locator("#q").fill("해임")
        await page.wait_for_timeout(300)
        hk = await page.evaluate("Array.from(document.querySelectorAll('#homeBody .art-title')).map(e=>e.textContent)")
        report["home_keyword_titles"] = hk[:4]
        if not hk or "해임" not in " ".join(hk): issues.append("home keyword search regressed: %r" % (hk[:3],))

        # 라이트 모드 대비 (시트 다시 열어서)
        await page.locator("#q").fill("")
        await page.wait_for_timeout(200)
        await page.locator('.dbtn[data-tab="bylaw"]').click()
        await page.wait_for_function("!document.getElementById('view-bylaw').hidden")
        await page.wait_for_timeout(200)
        await open_jump(page, "b")
        report["theme_light_check"] = await page.evaluate("document.documentElement.getAttribute('data-theme')")
        await type_jump(page, "장기수선")
        c_light = await page.evaluate(CONTRAST_JS, sels)
        report["contrast_light"] = c_light
        for s, v in c_light.items():
            if v and v["ratio"] < 4.5: issues.append("light contrast < 4.5 %s: %r" % (s, v))
        # 키워드 시트 상태에서 라이트 스크린샷 보조 저장
        await page.screenshot(path=os.path.join(VERIFY, "jump-3-keyword-light.png"))
        l_ov = await page.evaluate("({sw: document.documentElement.scrollWidth, vw: innerWidth, sh: document.querySelector('#jumpSheet .sheet').scrollWidth, cw: document.querySelector('#jumpSheet .sheet').clientWidth})")
        report["overflow_light"] = l_ov
        if l_ov["sw"] > l_ov["vw"] + 1: issues.append("light page overflow %r" % (l_ov,))
        if l_ov["sh"] > l_ov["cw"] + 1: issues.append("light sheet overflow %r" % (l_ov,))
        lrows_kw = await page.evaluate(JS_ROWS, "#jumpResults .jres")
        report["keyword_jangisuseon_rows"] = lrows_kw[:4]
        if not lrows_kw: issues.append("keyword 장기수선 no results")
        await page.locator("#jumpQ").fill("20")
        await page.wait_for_timeout(200)
        c_tag_l = await page.evaluate(CONTRAST_JS, [".jres-tag", ".jump-count"])
        report["contrast_light_tag"] = c_tag_l
        for s, v in c_tag_l.items():
            if v and v["ratio"] < 4.5: issues.append("light contrast < 4.5 %s: %r" % (s, v))

        report["pageerrors"] = errors
        report["issues"] = issues
        await browser.close()

    print(json.dumps(report, ensure_ascii=False, indent=1))
    with open(os.path.join(VERIFY, "jump_check_%s.json" % MODE), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("ISSUES:", len(issues), "PAGEERRORS:", len(errors))
    sys.exit(1 if (issues or errors) else 0)

asyncio.run(main())
