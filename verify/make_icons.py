# -*- coding: utf-8 -*-
"""서면아이파크 관리규약 법전 — IPARK 로고 기반 아이콘·OG 이미지 생성

첨부된 IPARK 워드마크(흰 바탕·검정 로고)를 Pillow로 정리해
순백(#FFFFFF) 정사각형 타일 위 가운데 정렬한 PNG를 만든다.
사용: python3 verify/make_icons.py
생성: assets/ipark-logo.png, icon-512/192/64.png, icon-maskable-512/192.png,
      apple-touch-icon.png, icon.svg, icon-maskable.svg, og-share.png
"""
import asyncio, os, base64, io
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/libs/root/usr/lib/x86_64-linux-gnu:/workspace/libs/usr/lib/x86_64-linux-gnu")
from PIL import Image
import numpy as np

ROOT = "/workspace/seomyeon-ipark-law"
SRC = "/workspace/attachments/2026-12-24/679-cbcdcde643124040b5bf8f56a5033ec0.jpg"
INK = (33, 33, 33)        # 첨부 로고 획 색(#212121)
WHITE = (255, 255, 255)


def wordmark_mask():
    """첨부 JPG에서 워드마크 영역을 잘라 가장자리를 정리한 알파 마스크(L)로 반환."""
    g = np.asarray(Image.open(SRC).convert("L"), dtype=np.float32)
    ys, xs = np.where(g < 128)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    crop = g[y0:y1 + 1, x0:x1 + 1]
    a = (255.0 - crop) / (255.0 - float(INK[0]))   # 획 1, 바탕 0
    a = np.clip((a - 0.05) / 0.90, 0.0, 1.0)        # JPEG 가장자리 잔결 제거
    return Image.fromarray((a * 255.0).round().astype(np.uint8), "L")


def tile(size, ratio):
    """순백 정사각형 타일 가운데에 워드마크를 ratio 비율 너비로 배치."""
    mask = wordmark_mask()
    mw, mh = mask.size
    tw = max(2, int(round(size * ratio)))
    th = max(2, int(round(tw * mh / mw)))
    m = mask.resize((tw, th), Image.LANCZOS)
    canvas = Image.new("RGB", (size, size), WHITE)
    ink = Image.new("RGB", (tw, th), INK)
    canvas.paste(ink, ((size - tw) // 2, (size - th) // 2), m)
    return canvas


def save(img, name):
    path = os.path.join(ROOT, "assets", name)
    img.save(path, "PNG", optimize=True)
    print("saved", name, img.size, img.mode)


def data_uri(path):
    with open(path, "rb") as f:
        return "data:image/png;base64," + base64.b64encode(f.read()).decode()


def write_svg(name, ratio_pct):
    """미사용 참고용 SVG — PNG 타일을 그대로 임베드한 순백 정사각형."""
    uri = data_uri(os.path.join(ROOT, "assets", "ipark-logo.png"))
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" '
           'role="img" aria-label="서면아이파크 관리규약 법전 앱 아이콘">'
           '<rect width="512" height="512" fill="#FFFFFF"/>'
           f'<image href="{uri}" x="0" y="0" width="512" height="512"/></svg>\n')
    with open(os.path.join(ROOT, "assets", name), "w", encoding="utf-8") as f:
        f.write(svg)
    print("saved", name)


OG_HTML = """<!doctype html><html lang=ko><head><meta charset=utf-8><style>
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css');
*{box-sizing:border-box;margin:0;padding:0}
body{width:1200px;height:630px;font-family:"Pretendard Variable",Pretendard,sans-serif;background:linear-gradient(135deg,#1C1C1E 0%,#0C0D10 55%,#1A2233 100%);color:#fff;overflow:hidden;position:relative}
.glow1{position:absolute;left:-140px;top:-160px;width:680px;height:680px;border-radius:50%;background:radial-gradient(circle,rgba(160,180,210,.28),rgba(160,180,210,0) 66%)}
.glow2{position:absolute;right:-120px;bottom:-220px;width:640px;height:640px;border-radius:50%;background:radial-gradient(circle,rgba(70,120,220,.34),rgba(70,120,220,0) 66%)}
.wrap{position:relative;z-index:2;height:100%;display:flex;align-items:center;padding:0 84px;gap:64px}
.left{flex:1}
.kicker{display:inline-flex;align-items:center;gap:10px;font-size:22px;font-weight:600;letter-spacing:-.01em;color:#C9D3E3;padding:10px 20px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);margin-bottom:30px}
h1{font-size:76px;line-height:1.12;font-weight:750;letter-spacing:-.035em;margin-bottom:22px}
h1 b{font-weight:800;color:#EAF1FF}
.sub{font-size:25px;line-height:1.5;color:#B9C1CE;font-weight:500;letter-spacing:-.015em}
.pills{display:flex;gap:12px;margin-top:36px;flex-wrap:wrap}
.pill{font-size:20px;font-weight:600;padding:9px 20px;border-radius:999px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.16);color:#E6ECF6}
.pill.blue{background:rgba(10,132,255,.22);border-color:rgba(90,170,255,.44);color:#BFE0FF}
.phone{width:286px;height:582px;border-radius:46px;background:#000;border:7px solid #2C2E34;box-shadow:0 40px 90px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.08);overflow:hidden;position:relative;flex:0 0 auto}
.scr{position:absolute;inset:0;background:#F2F2F7;color:#1C1C1E;padding:20px 16px 0;display:flex;flex-direction:column;gap:12px}
.sb{display:flex;justify-content:space-between;font-size:12px;font-weight:700;padding:0 4px}
.bar{display:flex;align-items:center;gap:9px;margin-top:4px}
.ic{width:30px;height:30px;border-radius:2px;background:#fff;display:grid;place-items:center;box-shadow:0 0 0 1px rgba(0,0,0,.10),0 1px 2px rgba(16,24,40,.12);overflow:hidden;flex:0 0 30px}
.ic img{display:block;width:30px;height:30px}
.ttl{font-size:16px;font-weight:750;letter-spacing:-.02em}
.search{margin-top:2px;height:40px;border-radius:13px;background:#fff;box-shadow:0 4px 14px rgba(16,24,40,.08);display:flex;align-items:center;padding:0 13px;gap:8px;color:#8E8E93;font-size:13px;font-weight:500}
.card{background:#fff;border-radius:18px;padding:14px 15px;box-shadow:0 4px 16px rgba(16,24,40,.07)}
.ck{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:700;color:#5E5E63;margin-bottom:8px}
.vb{font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px}
.warn{background:#FCE2E0;color:#8C1A15}.gap{background:#FFF0CE;color:#6B4200}.ok{background:#E0F2E5;color:#0F5B28}
.card h3{font-size:14px;font-weight:700;letter-spacing:-.02em;line-height:1.35;margin-bottom:5px}
.card p{font-size:11.5px;line-height:1.5;color:#5E5E63;font-weight:500}
.chips{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.ch{font-size:10px;font-weight:700;padding:4px 8px;border-radius:8px;background:#EFE9FC;color:#4A2E9E}
.ch.b{background:#E7F0FF;color:#0A55C2}.ch.l{background:#ECEBFF;color:#3F38B8}.ch.d{background:#E1F5F2;color:#0A6B63}
.dock{position:absolute;left:10px;right:10px;bottom:10px;height:58px;border-radius:20px;background:rgba(250,250,252,.9);box-shadow:0 8px 24px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:space-around;font-size:9px;font-weight:650;color:#8E8E93}
.dock .on{color:#0066D6}
.dk{display:flex;flex-direction:column;align-items:center;gap:3px}
.dot{width:20px;height:20px;border-radius:7px;border:1.6px solid currentColor;opacity:.9}
.right{position:relative;flex:0 0 auto;margin-top:44px}
.badge{position:absolute;left:50%;transform:translateX(-50%);top:-62px;white-space:nowrap;background:#fff;color:#1C1C1E;border-radius:18px;padding:13px 18px;box-shadow:0 18px 40px rgba(0,0,0,.4);font-size:15px;font-weight:750;letter-spacing:-.02em}
.badge span{display:block;font-size:11.5px;font-weight:600;color:#5E5E63;margin-top:2px}
</style></head><body>
<div class=glow1></div><div class=glow2></div>
<div class=wrap>
 <div class=left>
  <div class=kicker>🏛️ 아파트 관리업무 필수 법전</div>
  <h1>서면아이파크<br><b>관리규약 법전</b></h1>
  <div class=sub>관리규약 제1~84조 · 공동주택관리법 · 시행령 · 부산시 준칙 · 사업자 선정지침<br>대조 체크 53항목 · 검증 판례 37건 · 회의자료 자동 진단</div>
  <div class=pills><span class="pill blue">회의 검토 자동 진단</span><span class=pill>대조·판례</span><span class=pill>검색·북마크</span><span class=pill>오프라인 PWA</span></div>
 </div>
 <div class=right>
  <div class=badge>한눈에 적법성 점검<span>회의안건 붙여넣기 → 즉시 분석</span></div>
  <div class=phone><div class=scr>
    <div class=sb><span>9:41</span><span>●●● 100%</span></div>
    <div class=bar><div class=ic><img src="__IPARK_LOGO__" alt=""></div><div class=ttl>서면아이파크 법전</div></div>
    <div class=search>🔍 관리규약·공동주택관리법 검색</div>
    <div class=card>
      <div class=ck><span>회의 검토 · 종합 판정</span><span class="vb warn">위배 위험 2</span></div>
      <h3>장기수선충당금 일반 수선 집행 안건</h3>
      <p>장기수선계획에 없는 항목을 충당금으로 지급하면 용도 외 사용(법 제90조③)에 해당할 수 있습니다.</p>
      <div class=chips><span class="ch b">관리규약 제58조</span><span class=ch>법 제30조</span><span class=ch>법 제90조</span></div>
    </div>
    <div class=card>
      <div class=ck><span>대조 체크</span><span class="vb gap">절차 보완</span></div>
      <h3>기존 사업자 재계약 — 전체 입주자등 과반수 동의</h3>
      <p>1/10 이의 없음만으로 재계약하면 법 제7조①1의2 위반 소지가 있습니다.</p>
      <div class=chips><span class="ch d">시행령 제13조</span><span class="ch b">관리규약 제44조의2</span></div>
    </div>
    <div class=card style="height:74px"></div>
    <div class=dock><div class="dk on"><div class=dot></div><span>홈·검색</span></div><div class=dk><div class=dot></div><span>관리규약</span></div><div class=dk><div class=dot></div><span>법령·준칙</span></div><div class=dk><div class=dot></div><span>대조·판례</span></div><div class=dk><div class=dot></div><span>회의 검토</span></div></div>
  </div></div>
 </div>
</div>
</body></html>"""


async def render_og(html, out_png):
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        pg = await b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        await pg.set_content(html)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=out_png)
        await b.close()


def main():
    # 헤더 로고·일반 아이콘: 워드마크가 타일 너비의 84% (양옆 8% 여백)
    save(tile(256, 0.84), "ipark-logo.png")
    save(tile(512, 0.84), "icon-512.png")
    save(tile(192, 0.84), "icon-192.png")
    save(tile(64, 0.84), "icon-64.png")
    save(tile(180, 0.84), "apple-touch-icon.png")
    # 마스커블: 안전 영역(중앙 80% 원) 안에 들어오도록 66%
    save(tile(512, 0.66), "icon-maskable-512.png")
    save(tile(192, 0.66), "icon-maskable-192.png")
    write_svg("icon.svg", 84)
    write_svg("icon-maskable.svg", 66)
    html = OG_HTML.replace("__IPARK_LOGO__", data_uri(os.path.join(ROOT, "assets", "ipark-logo.png")))
    asyncio.run(render_og(html, os.path.join(ROOT, "assets", "og-share.png")))
    print("og saved; icons done")


if __name__ == "__main__":
    main()
