"""나이트 책 원고(night-novel.raw.json)를 책 한 쪽(548×680, 1단)에 맞게 쪽 단위로 끊어 src/data/luciaNovel.js 로 만든다.
실제 폰트·CSS로 재서 넘치지 않는 만큼만 채운다. 사용: `npm run build && npx vite preview --port 4173` 를 켜 둔 채 python3 scripts/paginate-novel.py (playwright, google-chrome 필요)"""
import json, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
raw = json.loads((root / 'scripts/night-novel.raw.json').read_text())
html = f"""<!doctype html><meta charset=utf-8><style>
@font-face {{ font-family:'Bookk Myungjo'; src:url('/fonts/BookkMyungjo-Lt.woff2'); font-weight:400 }}
@font-face {{ font-family:'Bookk Myungjo'; src:url('/fonts/BookkMyungjo-Bd.woff2'); font-weight:700 }}
*{{box-sizing:border-box}}
.text{{position:absolute;top:0;left:0;width:548px;height:680px;overflow:hidden;font-family:'Bookk Myungjo',serif;font-weight:400;font-size:23px;line-height:40px;word-break:keep-all;letter-spacing:-.01em}}
.text p{{margin:0;text-indent:1em}} .text p.k{{text-indent:0}}
.ch{{margin:44px 0 20px;break-inside:avoid}} .ch:first-child{{margin-top:6px}}
.ch em{{display:block;font-style:normal;font-size:17px;line-height:24px;letter-spacing:.2em}}
.ch strong{{display:block;font-weight:700;font-size:31px;line-height:44px;margin-top:4px;letter-spacing:-.02em}}
.ch i{{display:block;font-size:16px;line-height:26px;margin-top:6px;font-style:italic}}
.ch::after{{content:'';display:block;width:36px;margin-top:18px;border-top:1px solid #000}}
</style><div class=text id=t></div>"""
JS = """
async ({raw, lastH}) => {
  await document.fonts.load("26px 'Bookk Myungjo'"); await document.fonts.load("700 26px 'Bookk Myungjo'"); await document.fonts.ready
  const t = document.getElementById('t')
  const render = (items, h) => {
    t.style.height = h + 'px'
    t.innerHTML = items.map(i => i.c ? `<div class=ch><em>${String(i.c).padStart(2,'0')}</em><strong>${i.t}</strong><i>${i.s}</i></div>` : `<p class="${i.k ? 'k' : ''}">${i.x}</p>`).join('')
  }
  const fits = (items, h = 680) => { render(items, h); return t.scrollHeight <= t.clientHeight + 1 }
  const pages = []; let cur = []
  const flush = () => { if (cur.length) pages.push(cur); cur = [] }
  const addText = (x, k0) => {
    let rest = x, k = k0
    while (rest) {
      if (fits([...cur, { x: rest, k }])) { cur.push({ x: rest, k }); return }
      const words = rest.split(' ')
      let lo = 0, hi = words.length - 1 // 앞에서 lo개 단어까지 들어가는 최댓값
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (fits([...cur, { x: words.slice(0, mid).join(' '), k }])) lo = mid; else hi = mid - 1 }
      if (lo === 0) { flush(); continue }
      cur.push({ x: words.slice(0, lo).join(' '), k }); flush()
      rest = words.slice(lo).join(' '); k = true
    }
  }
  raw.forEach((ch, n) => {
    const head = { c: n + 1, t: ch.t, s: ch.s }
    if (!fits([...cur, head, { x: ch.p[0].slice(0, 36) }])) flush()
    cur.push(head)
    ch.p.forEach(p => addText(p, false))
  })
  // 마지막 쪽은 아래에 맺음 문장이 들어갈 자리를 비워 둔다
  while (!fits(cur, lastH)) {
    const last = cur.pop(); flush()
    cur.push(last.c ? last : { x: last.x, k: true })
  }
  flush()
  return pages
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(); pg.goto('http://localhost:4173/'); pg.evaluate('h => { document.open(); document.write(h); document.close() }', html); pg.wait_for_timeout(300)
    pages = pg.evaluate(JS, {'raw': raw, 'lastH': 560}); b.close()
out = '// 나이트 모드 책 본문 — scripts/night-novel.raw.json 을 scripts/paginate-novel.py 로 쪽 단위로 끊은 결과(직접 고치지 말고 원고를 고친 뒤 다시 만든다).\n// c: 장 제목(번호·제목·소제목) · x: 본문 · k: 앞 쪽에서 이어지는 문단.\nexport const NIGHT_PAGES = ' + json.dumps(pages, ensure_ascii=False, indent=1) + '\n'
(root / 'src/data/luciaNovel.js').write_text(out)
print(len(pages), 'pages')
