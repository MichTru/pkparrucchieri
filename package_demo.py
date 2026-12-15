from pathlib import Path
import base64, json, re
from html import escape

work = Path(__file__).parent
dist = work/'dist'
css = (dist/'stile.css').read_text()
css = re.sub(r'url\((media/[^)]+\.woff)\)', lambda match: 'url(data:font/woff;base64,'+base64.b64encode((dist/match[1]).read_bytes()).decode()+')', css)
css = re.sub(r'url\((media/pk-trama\.webp)\)', lambda match: 'url(data:image/webp;base64,'+base64.b64encode((dist/match[1]).read_bytes()).decode()+')', css)
agenda = (dist/'agenda-demo.js').read_text().removesuffix('activateAgenda();\n')
js = (dist/'richiesta.js').read_text().removesuffix('activateBooking();\n')
motion = (dist/'motion.js').read_text().removesuffix('activateMotion();\n')
def embed_page(path, inline_js=True):
    html = re.sub(r'<link rel="stylesheet" href="stile\.css(?:\?[^"]*)?">', lambda _: '<style>'+css+'</style>', path.read_text())
    if inline_js:
        html = html.replace('<script src="richiesta.js" defer></script>', '<script>'+js.replace('location.search','(window.name || "")')+'</script>')
    html = re.sub(r' srcset="[^"]+w"', '', html)
    return re.sub(r'(?<=src=")media/[^"]+|(?<=href=")media/[^"]+|(?<=srcset=")media/[^"]+', lambda m: embed_media(m[0]), html)

def embed_media(path):
    if '1240' in path:
        return path
    mime = {'.jpg':'image/jpeg','.gif':'image/gif'}.get(Path(path).suffix,'image/webp')
    return 'data:'+mime+';base64,'+base64.b64encode((dist/path).read_bytes()).decode()

screens = [embed_page(dist/name,False) for name in ('index.html','direzione-b.html')]
compare = f'''<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>PK Parrucchieri · Direzioni mobile</title>
<style>body{{margin:0;background:#e7dfd1;color:#251d15;font:16px/1.5 system-ui}}main{{max-width:900px;margin:auto;padding:26px 15px}}h1{{font:normal clamp(2.4rem,6vw,4.4rem)/1 Georgia;margin:0}}.row{{display:flex;flex-wrap:wrap;justify-content:center;gap:22px}}article{{width:min(390px,100%)}}iframe{{display:block;border:0;width:100%;height:800px;background:#fff}}h2{{font:normal 1.65rem Georgia;margin:.4em 0}}p{{max-width:58ch}}.instructions{{padding:8px 0}}</style>
<main><h1>PK Parrucchieri</h1><p class="instructions">Due homepage mobile. La direzione A è quella sviluppata per il sito. Scorri ogni schermata per confrontare i servizi.</p>
<div class="row"><article><h2>A · Editoriale chiara</h2><iframe title="Direzione A a larghezza mobile" sandbox srcdoc="{escape(screens[0],quote=True)}"></iframe></article>
<article><h2>B · Scura e fotografica</h2><iframe title="Direzione B a larghezza mobile" sandbox srcdoc="{escape(screens[1],quote=True)}"></iframe></article></div></main></html>'''
(work.parent/'PK-Direzioni-mobile.html').write_text(compare)
# Una sola pagina trasportabile, con le sette schermate e asset incorporati.
offline = {}
for path in dist.glob('*.html'):
    if path.name in {'direzione-b.html', 'confronto-mobile.html', 'anteprima-offline.html', 'gestione.html', 'politica-dati.html'}:
        continue
    page = embed_page(path)
    body = page.split('<body class="">',1)[1].split('</body>',1)[0]
    body = re.sub(r'<script(?:\s[^>]*)?>.*?</script>', '', body, flags=re.S)
    offline[path.name]=body
data=json.dumps(offline,ensure_ascii=False).replace('</','<\\/')
portal = '''<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>PK Parrucchieri · Anteprima</title><style>'''+css+'''</style><body><div id="view"></div><script>
const pages = '''+data+''';
const container = document.querySelector('#view');
function renderPage(){
  const url = new URL(location.hash.slice(1) || 'index.html', 'https://preview.invalid/');
  const page = Object.hasOwn(pages,url.pathname.slice(1)) ? url.pathname.slice(1) : 'index.html';
  container.innerHTML = pages[page];
  const screen = document.createElement('div');
  screen.append(...container.childNodes);
  container.append(screen);
  activateBooking(screen, url.search, false);
  activateAgenda(screen);
  if (url.hash) {
    const target = container.querySelector(url.hash);
    if (target) { target.tabIndex = -1; target.focus(); target.scrollIntoView(); }
  } else window.scrollTo(0,0);
  activateMotion(container);
  document.title = (container.querySelector('h1')?.innerText || 'PK Parrucchieri').trim() + ' · PK';
}
container.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const href = link.getAttribute('href');
  if (href.startsWith('#')) {
    const target = container.querySelector(href);
    if (!target) return;
    event.preventDefault();
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    return;
  }
  if (!Object.hasOwn(pages,href.split(/[?#]/)[0])) return;
  event.preventDefault();
  if (location.hash.slice(1) === href) renderPage();
  else location.hash = href;
});
'''+agenda+'''
'''+js+'''
'''+motion+'''
window.addEventListener('hashchange', renderPage);
renderPage();
</script></body></html>'''
(work.parent/'PK-Anteprima.html').write_text(portal)
(dist/'confronto-mobile.html').write_text(compare)
(dist/'anteprima-offline.html').write_text(portal)
