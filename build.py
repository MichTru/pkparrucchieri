from pathlib import Path
from html import escape
import json

root = Path(__file__).parent / 'dist'
pages = {
    'index.html': ('Parrucchiere a Lugo, al Globo | PK Parrucchieri', 'Taglio uomo e donna, colore e acconciature al Centro Commerciale Globo di Lugo.', 'PK Parrucchieri a Lugo'),
    'uomo.html': ('Taglio uomo a Lugo | PK Parrucchieri', 'Scopri il percorso uomo di PK a Lugo, dal taglio classico alla sfumatura.', 'Taglio uomo a Lugo'),
    'donna.html': ('Taglio donna, colore e balayage a Lugo | PK Parrucchieri', 'Taglio, acconciature, colore, balayage e cheratina da PK Parrucchieri a Lugo.', 'Taglio e colore donna'),
    'lavori.html': ('I lavori di PK Parrucchieri | Lugo', 'Guarda i lavori di taglio uomo e acconciatura pubblicati da PK Parrucchieri.', 'I lavori di PK'),
    'salone.html': ('Il salone e il team | PK Parrucchieri a Lugo', 'Conosci il salone PK al Centro Commerciale Globo e scopri i percorsi Uomo e Donna.', 'Il salone al Globo'),
    'contatti.html': ('Contatti e indicazioni | PK Parrucchieri Lugo', 'Indirizzo, recapiti e indicazioni per PK Parrucchieri al Centro Commerciale Globo.', 'Vieni al Globo'),
    'appuntamento.html': ('Richiedi appuntamento | PK Parrucchieri', 'Prova il percorso per richiedere un appuntamento dal cellulare.', 'Richiedi appuntamento'),
}
labels = {'uomo.html':'Uomo','donna.html':'Donna','lavori.html':'Lavori','salone.html':'Salone','contatti.html':'Contatti'}
phone = '+39 0545 27528'
maps = 'https://www.google.com/maps/search/?api=1&amp;query=PK+Parrucchieri+Via+Foro+Boario+30+Lugo'
services = {
 'uomo': [('taglio-uomo','Taglio uomo','Per rivedere la forma del taglio o mantenere quella che hai già.')],
 'donna': [
 ('taglio-donna','Taglio donna','Per definire lunghezza, volume e forma con il team.'),
 ('acconciatura','Acconciatura','Per valutare raccolti, onde e altre idee di styling.'),
 ('colore','Colore','Per parlare di tonalità, ricrescita o mantenimento.'),
 ('balayage','Balayage','Per valutare il punto di partenza e il risultato desiderato con il team.'),
 ('cheratina','Cheratina','Chiedi al salone se il trattamento è adatto alla tua routine e al tuo capello.')]
}
def photo(asset, alt, early=False):
    mode = 'fetchpriority="high"' if early else 'loading="lazy" decoding="async"'
    return f'<img src="media/{asset}-620.webp" srcset="media/{asset}-620.webp 620w, media/{asset}-1240.webp 1240w" sizes="(max-width:780px) 100vw, 52vw" alt="{alt}" {mode}>'
def cta(href='appuntamento.html', label='Richiedi appuntamento', style=''):
    return f'<a class="button {style}" href="{href}">{label}</a>'
def section(title, content):
    return f'<section class="section"><div class="section-head"><h2>{title}</h2></div>{content}</section>'
def intro(label,h1,lead):
    return f'<section class="section"><p class="eyebrow">{label}</p><h1>{h1}</h1><p class="lede">{lead}</p></section>'
man = ('uomo','Taglio corto con sfumatura e dettaglio rasato')
woman = ('donna','Acconciatura raccolta con onde e schiariture')
salon = ('salone','Specchi e postazioni nel salone PK al Globo')
def tile(asset, title, copy, href, label):
    return f'<article class="tile">{photo(*asset)}<div class="tile-body"><h3>{title}</h3><p>{copy}</p>{cta(href,label,"clean")}</div></article>'
def profile_icon(profile):
    figures = {
        'uomo': '<circle cx="12" cy="5" r="2"/><path d="M7.5 13.5v-2a3.5 3.5 0 0 1 3.5-3.5h2a3.5 3.5 0 0 1 3.5 3.5v2M10 12v8m4-8v8"/>',
        'donna': '<circle cx="12" cy="5" r="2"/><path d="M10 8.5h4l3 7h-3v4.5m-4 0v-4.5H7l3-7Z"/>',
        'all': '<circle cx="8" cy="7" r="2.3"/><circle cx="16" cy="7" r="2.3"/><path d="M3 19v-2a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v2m1-6h3a4 4 0 0 1 4 4v2"/>',
    }
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{figures[profile]}</svg>'

def service_choice(category, name, copy, asset, slug):
    href = f'appuntamento.html?servizio={slug}'
    details = f'{category}.html#servizio-{slug}'
    minutes = {'taglio-uomo':30, 'taglio-donna':45, 'balayage':120, 'acconciatura':60, 'cheratina':90}[slug]
    return f'<article class="explorer-item" data-category="{category}"><div class="explorer-card"><div class="explorer-image">{photo(*asset)}</div><div class="explorer-caption"><h3>{name}</h3><p>{copy}</p><p class="service-metadata">{minutes} min · durata demo<br>Prezzo da confermare</p><div class="card-actions"><a class="explorer-select" href="{details}">Scopri</a><a class="button" href="{href}" aria-label="Prenota {name.lower()}">Prenota</a></div></div></div></article>'


def homepage(night=False):
    if not night:
        featured = ('look-a','Acconciatura su capelli castani con riflessi')
        gallery = ''.join(f'<figure class="portfolio-shot">{photo(*asset)}<figcaption>{caption}</figcaption></figure>' for asset,caption in [(man,'Sfumatura corta'),(woman,'Raccolto con onde'),(('look-b','Raccolto mosso visto di profilo'),'Raccolto mosso'),(('look-c','Chignon con fermaglio'),'Chignon')])
        return f"""<section class="campaign salon-opening" aria-labelledby="titolo">
        <div class="opening-copy">
          <h1 id="titolo">Capelli, a modo tuo.</h1>
          <p class="opening-description">Taglio, colore e styling a Lugo.</p>
          <div class="campaign-actions">{cta(label="Prenota")}<a href="#percorsi" data-start-filter="uomo">Uomo</a><a href="#percorsi" data-start-filter="donna">Donna</a></div>
        </div>
        <figure class="opening-photo"><picture><source media="(max-width:780px)" srcset="media/hero-piega-mobile.webp"><img src="media/hero-piega.webp" srcset="media/hero-piega-mid.webp 1440w, media/hero-piega.webp 2280w" sizes="100vw" width="2280" height="1282" fetchpriority="high" alt="Ritratto di campagna con piega a onde e monogramma PK"></picture><figcaption>Immagine di campagna illustrativa</figcaption></figure>
        </section>
        <section class="reference-services service-explorer" id="percorsi" aria-labelledby="servizi-title">
          <div class="reference-inner explorer-layout">
            <div class="explorer-intro" data-reveal><h2 id="servizi-title">Scegli il servizio.</h2>
              <div class="service-filters" aria-label="Filtra servizi" hidden>
                <button type="button" aria-pressed="true" data-filter="all">{profile_icon("all")}<span>Tutti</span></button>
                <button type="button" aria-pressed="false" data-filter="uomo">{profile_icon("uomo")}<span>Uomo</span></button>
                <button type="button" aria-pressed="false" data-filter="donna">{profile_icon("donna")}<span>Donna</span></button>
              </div>
            </div>
            <div class="explorer-carousel-controls" hidden aria-label="Sfoglia servizi"><button type="button" class="button clean" data-slide="-1" aria-label="Servizio precedente">←</button><button type="button" class="button clean" data-slide="1" aria-label="Servizio successivo">→</button></div>
            <div class="explorer-list" tabindex="0" aria-label="Schede servizi">
              {service_choice('uomo','Taglio uomo','Per rinfrescare il taglio o definire la sfumatura.',man,'taglio-uomo')}
              {service_choice('donna','Taglio donna','Per cambiare lunghezza o dare forma ai capelli.',woman,'taglio-donna')}
              {service_choice('donna','Colore e balayage','Per ritoccare il colore o valutare una schiaritura.',featured,'balayage')}
              {service_choice('donna','Acconciature','Per un raccolto o uno styling da occasione.',('look-b','Raccolto mosso visto di profilo'),'acconciatura')}
              {service_choice('donna','Trattamenti','Per valutare il trattamento adatto ai capelli.',('look-c','Chignon su capelli scuri'),'cheratina')}
            </div>
          </div>
        </section>
        <section class="reference-gallery" aria-labelledby="portfolio-title">
          <div class="reference-inner reference-gallery-layout" data-reveal>
            <div class="folio-copy"><h2 id="portfolio-title">Lavori<br>dal salone</h2><p>Tagli e acconciature realizzati da PK.</p>{cta('lavori.html','Guarda la galleria','clean')}</div>
            <div class="reference-portfolio"><div class="portfolio-window" id="foto-lavori" tabindex="0" aria-label="Scorri i lavori di PK">{gallery}</div>
            <div class="photo-controls" aria-label="Seleziona un lavoro"><button type="button" aria-controls="foto-lavori" aria-pressed="true" data-photo="0">Sfumatura</button><button type="button" aria-controls="foto-lavori" aria-pressed="false" data-photo="1">Onde</button><button type="button" aria-controls="foto-lavori" aria-pressed="false" data-photo="2">Raccolto</button><button type="button" aria-controls="foto-lavori" aria-pressed="false" data-photo="3">Chignon</button></div></div>
          </div>
        </section>
        <aside class="reviews-wrap" aria-label="Recensioni del salone">
          <a class="review-badge" href="{maps}" aria-label="Leggi le recensioni su Google: 3,9 su 5, rilevato a novembre 2026">
            <span class="review-stars" aria-hidden="true">★★★★★</span>
            <span class="review-badge-score">3,9<span> / 5</span></span>
            <span class="review-badge-source">Recensioni Google</span>
            <span class="review-badge-arrow" aria-hidden="true">↗</span>
          </a>
        </aside>
        <section class="reference-visit" data-reveal><picture><source media="(prefers-reduced-motion: reduce)" srcset="media/salone-620.webp"><img src="media/salone-loop.gif" loading="lazy" decoding="async" width="420" height="260" alt="Tre inquadrature degli interni del salone PK"></picture><div><h2>Ti aspettiamo<br>al Globo.</h2><p>Via Foro Boario 30, Lugo (RA)</p>{cta('contatti.html','Orari e indicazioni','clean')}</div></section>
        <a class="back-top" href="#contenuto" aria-label="Torna all’inizio">↑</a><a class="mobile-book" href="appuntamento.html">Prenota</a>
        """
    title = 'PK.<br>Il tuo <em>salone.</em>' if night else 'Parrucchieri<br>a <em>Lugo.</em>'
    asset = salon if night else woman
    caption = 'Il salone PK al Globo' if night else 'Acconciatura · foto dal sito PK'
    hero = f'''<div class="hero"><div class="hero-copy"><p class="eyebrow">PK Parrucchieri · Centro Commerciale Globo</p>
    <h1>{title}</h1><p class="lede">Taglio uomo, taglio donna, colore e acconciature.</p>{cta()}
    <div class="choices" aria-label="Percorsi del salone"><a href="uomo.html">Uomo</a><a href="donna.html">Donna</a></div></div>
    <figure class="hero-photo">{photo(*asset, early=True)}<figcaption>{caption}</figcaption></figure></div>'''
    cards = '<div class="grid">'+tile(man,'Uomo','Dal taglio classico alla sfumatura.','uomo.html','Esplora Uomo')+tile(woman,'Donna','Taglio, colore e acconciature.','donna.html','Esplora Donna')+'</div>'
    visit = f'<div class="split">{photo(*salon)}<div><p>Centro Commerciale Globo<br>Via Foro Boario 30, Lugo (RA)</p>{cta("contatti.html","Orari e indicazioni","clean")}</div></div>'
    return hero+section('Uomo e Donna',cards)+section('Al Globo, a Lugo',visit)
def path_page(key, asset, lead):
    extra = {'taglio-uomo':'Parla con il parrucchiere della lunghezza e dell’effetto che vuoi ottenere.',
      'taglio-donna':'Valuta forma, volume e lunghezze a partire dal taglio attuale.',
      'acconciatura':'Se hai un’occasione, indica lo stile e porta una foto d’ispirazione.',
      'colore':'Puoi scegliere il servizio o partire da una consulenza. Una foto dei capelli può aiutare.',
      'balayage':'Puoi mostrare il colore di partenza e il risultato desiderato con una foto.',
      'cheratina':'Chiedi al team di valutare lo stato del capello e la manutenzione a casa.'}
    rows = ''.join(f'<article class="service" id="servizio-{slug}"><div><h3>{name}</h3><p>{copy}</p><p>{extra[slug]}</p></div>{cta("appuntamento.html?servizio="+slug,"Prenota","clean")}</article>' for slug,name,copy in services[key])
    return f'<section class="service-feature"><div><p class="eyebrow">PK Parrucchieri · {key.title()}</p><h1>{pages[key+".html"][2]}</h1><p class="lede">{lead}</p><a class="button clean" href="#servizi">Esplora i servizi</a></div><figure>{photo(*asset, early=True)}</figure></section><section id="servizi" class="section service-list"><h2>I servizi</h2>{rows}</section>'

options = ''.join(f'<optgroup label="{key.title()}">'+''.join(f'<option value="{slug}">{name}</option>' for slug,name,_ in items)+'</optgroup>' for key, items in services.items())
booking_form = f"""
<form class="form booking-form" id="richiesta">
  <ol class="booking-steps" aria-label="Passaggi della richiesta" hidden><li aria-current="step">Servizio</li><li>Parrucchiere</li><li>Data e ora</li><li>Riepilogo</li></ol>
  <div data-booking-stage="0">
    <h3 class="booking-stage-title" tabindex="-1">Che servizio desideri?</h3>
    <label>Servizio<select id="servizio" required><option value="">Scegli il servizio</option>{options}</select></label>
    <fieldset class="booking-kind" hidden><legend>Come vuoi iniziare?</legend><label><input type="radio" name="tipo" value="servizio" checked> Prenota il servizio</label><label><input type="radio" name="tipo" value="consulenza"> Parti da una consulenza</label><label>Foto di riferimento, facoltativa<input type="file" id="foto-riferimento" accept="image/*"></label><p class="note">La foto resta nel browser durante la prova.</p><img class="booking-photo" alt="Anteprima della foto di riferimento" hidden></fieldset>
  </div>
  <div data-booking-stage="1" hidden>
    <h3 class="booking-stage-title" tabindex="-1">Con chi vuoi venire?</h3>
    <fieldset class="booking-team"><legend>Parrucchiere <small>· Profili di esempio</small></legend><div class="booking-people"></div></fieldset>
  </div>
  <div data-booking-stage="2">
    <h3 class="booking-stage-title" tabindex="-1">Quando preferisci venire?</h3>
    <div class="booking-dates" aria-label="Prossimi giorni" hidden></div>
    <div class="calendar-actions" hidden><button type="button" class="button clean booking-first">Primo posto libero</button><button type="button" class="button clean booking-month" aria-expanded="false">Calendario</button></div>
    <div class="booking-when">
      <label>Giorno preferito<input type="date" id="giorno" required></label>
      <label>Fascia oraria<select id="fascia" required><option value="">Scegli una fascia</option><option>Mattina</option><option>Primo pomeriggio</option><option>Tardo pomeriggio</option></select></label>
    </div>
    <div class="booking-slots" hidden>
      <p class="note">Orari dimostrativi</p>
      <div class="slots-period" data-period="Mattina"><p>Mattina</p><div class="booking-slot-grid" aria-label="Orari del mattino"></div></div><div class="slots-period" data-period="Pomeriggio"><p>Pomeriggio</p><div class="booking-slot-grid" aria-label="Orari del pomeriggio"></div></div>
      <p class="booking-slot-status note" role="status"></p>
    </div>
    <div id="dati-contatto" hidden><label>Telefono<input type="tel" id="telefono" autocomplete="tel" maxlength="32"></label><label class="trappola" aria-hidden="true">Sito web<input id="sito" tabindex="-1" autocomplete="off"></label><p class="note"><a href="politica-dati.html">Come usiamo il recapito</a></p></div>
  </div>
  <div data-booking-stage="3" hidden>
    <h3 class="booking-stage-title" tabindex="-1">Controlla la richiesta.</h3>
    <div class="demo-contact" hidden><label>Nome<input id="demo-nome" autocomplete="off" maxlength="36" placeholder="Es. Cliente demo"></label><label>Telefono<input type="tel" id="demo-telefono" autocomplete="off" placeholder="Es. 333 000 0000"></label><button class="button clean demo-fill" type="button">Usa dati di esempio</button></div>
    <dl class="booking-review"><div><dt>Servizio</dt><dd data-review="service"></dd></div><div><dt>Giorno preferito</dt><dd data-review="date"></dd></div><div><dt>Orario</dt><dd data-review="time"></dd></div><div class="review-person" hidden><dt>Parrucchiere</dt><dd data-review="person"></dd></div><div data-review-contact hidden><dt>Telefono</dt><dd data-review="phone"></dd></div></dl>
  </div>
  <p class="note" id="modalita">Modalità demo. Puoi provare il modulo senza inviare dati.</p>
  <div class="booking-controls"><button class="button clean booking-back" type="button" hidden>Indietro</button><button class="button" type="submit">Verifica il riepilogo</button></div>
  <div id="riepilogo" role="status" tabindex="-1" hidden></div><div class="booking-result-actions" hidden><button type="button" class="button clean booking-export">Aggiungi al calendario</button><a class="button clean booking-edit" href="agenda-demo.html">Sposta o annulla</a></div>
</form>"""

booking_help = '<p class="note booking-help">Preferisci parlare con noi? <a href="tel:+39054527528">Chiama il salone</a>.</p>'
booking_dialog = f'<dialog class="booking-dialog" aria-labelledby="booking-title"><div class="booking-heading"><h2 id="booking-title">Richiedi appuntamento</h2><button class="booking-close" type="button" aria-label="Chiudi appuntamento">×</button></div>{booking_form}{booking_help}</dialog>'
appointment = intro('PK Parrucchieri','Richiedi appuntamento','Scegli il servizio e indica quando preferisci venire.')+f'<section class="section">{booking_form}{booking_help}</section>'

contents = {
 'index.html':homepage(),
 'uomo.html':path_page('uomo',man,'Due parrucchieri seguono il percorso uomo del salone.'),
 'donna.html':path_page('donna',woman,'Il team Donna segue tagli, acconciature, colore e trattamenti. Per il balayage puoi simulare una richiesta di consulenza.'),
 'lavori.html':intro('Portfolio','I lavori di PK','Una selezione di immagini già pubblicate sul sito del salone.')+section('Taglio e acconciatura','<div class="grid">'+tile(man,'Sfumatura corta','Taglio con dettaglio laterale rasato.','uomo.html','Percorso Uomo')+tile(woman,'Raccolto con onde','Acconciatura con lunghezze mosse.','donna.html','Percorso Donna')+'</div>'),
 'salone.html':intro('Centro Commerciale Globo','Il salone al Globo','PK Parrucchieri si trova in Via Foro Boario 30, a Lugo.')+section('Il team',f'<div class="split">{photo(*salon)}<div><h3>Uomo e Donna</h3><p class="lede">Due parrucchieri seguono i tagli uomo. Il team Donna si occupa di taglio, colore e acconciature.</p><div class="choices"><a href="uomo.html">Servizi Uomo</a><a href="donna.html">Servizi Donna</a></div></div></div>')+section('Dentro il salone','<div class="grid">'+photo('salone-2','Area di attesa e reception di PK')+photo('salone-3','Reception e postazioni nel salone')+'</div>'),
 'contatti.html':intro('PK Parrucchieri · Lugo','Vieni al Globo','Via Foro Boario 30, 48022 Lugo (RA).')+section('Indirizzo e orari',f'<div class="split"><div><p><strong>Centro Commerciale Globo</strong><br>Via Foro Boario 30, Lugo (RA)</p><p>Lunedì–sabato 09:00–20:00<br>Domenica chiuso</p><p class="note">Orari pubblicati sul sito attuale.</p><p><a href="tel:+39054527528">{phone}</a></p>{cta(maps,"Apri indicazioni","clean")}</div>{photo(*salon)}</div>'),
 'appuntamento.html':appointment,
 'agenda-demo.html':intro('Prova lato salone','Agenda appuntamenti','Agenda di esempio. Le operazioni restano in questo browser.')+"""<section class="section agenda-board"><p class="note agenda-empty">Gli appuntamenti di prova compariranno qui.</p><div class="agenda-entries"></div><details class="agenda-block"><summary>Simula un orario occupato</summary><form class="agenda-block-form"><label>Giorno<input type="date" name="date" required></label><label>Ora<select name="time"></select></label><label>Parrucchiere<select name="person"></select></label><button class="button" type="submit">Occupa l’orario</button></form></details><div class="agenda-status note" role="status"></div><p><a href="index.html">Torna al sito</a></p></section>""",

}
def layout(filename, body, night=False, concept=False):
    title,description,_ = pages.get('index.html' if concept else filename, ('Agenda demo · PK Parrucchieri','Gestisci gli appuntamenti di prova di PK.','Agenda appuntamenti'))
    nav_items = [('index.html#percorsi','Servizi'),('lavori.html','Lavori'),('salone.html','Salone')]
    links = ''.join(f'<a href="{url}"'+(' aria-current="page"' if filename==url else '')+f'>{label}</a>' for url,label in nav_items)
    concept_bar = '<div class="concept-tag wrap">Direzione B · Intima e fotografica · <a href="index.html">Direzione A</a></div>' if concept else ''
    return f'''<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><meta name="description" content="{escape(description)}"><title>{title}</title><link rel="icon" href="media/logo-pk-oro.webp"><link rel="stylesheet" href="stile.css"></head>
    <body class="{'night' if night else ''}"><a class="skip" href="#contenuto">Vai al contenuto</a>{concept_bar}
    <header class="mast mast-pk wrap"><a class="brand" href="index.html" aria-label="PK Parrucchieri, home"><img class="brand-mark brand-mark-exact" src="media/logo-pk-esatto.webp" alt="" width="45" height="45"><span class="brand-label">PK Parrucchieri</span></a>
    <nav aria-label="Menu principale">{links}</nav><details class="mobile-navigation"><summary aria-label="Menu"><span></span><span></span></summary><nav aria-label="Menu mobile">{links}<a href="contatti.html">Contatti</a></nav></details>{cta(label="Appuntamento")}</header>
    <main class="wrap" id="contenuto">{body}</main>
    <footer class="footer wrap"><nav class="footer-links" aria-label="Collegamenti del salone">{links}<a href="contatti.html">Contatti</a><a href="agenda-demo.html">Agenda demo</a></nav><span>PK Parrucchieri · Via Foro Boario 30, Lugo (RA)</span><span>Anteprima dimostrativa · <a href="tel:+39054527528">{phone}</a></span></footer>
    {booking_dialog if filename != 'appuntamento.html' else ''}
    <script src="agenda-demo.js" defer></script><script src="richiesta.js" defer></script><script src="motion.js" defer></script></body></html>'''
for filename, body in contents.items():
    (root/filename).write_text(layout(filename, body))
(root/'direzione-b.html').write_text(layout('direzione-b.html',homepage(True),True,True))

live_urls={'index.html':'/','uomo.html':'/taglio-uomo/','donna.html':'/servizi-donna/','salone.html':'/salone/','lavori.html':'/lavori/','contatti.html':'/contatti/','appuntamento.html':'/appuntamento/'}
domain='https://www.pkparrucchieri.com'
launch=root.parent/'lancio'
launch.mkdir(exist_ok=True)
(launch/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{domain}{path}</loc></url>\n' for path in live_urls.values())+'</urlset>\n')
(launch/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+domain+'/sitemap.xml\n')
(launch/'hair-salon.json').write_text(json.dumps({'@context':'https://schema.org','@type':'HairSalon','@id':domain+'/#salone','url':domain+'/','name':'PK Parrucchieri','telephone':'+39054527528','address':{'@type':'PostalAddress','streetAddress':'Via Foro Boario 30','addressLocality':'Lugo','addressRegion':'RA','postalCode':'48022','addressCountry':'IT'}}, ensure_ascii=False,indent=2))
(launch/'canonical.json').write_text(json.dumps({file:domain+path for file,path in live_urls.items()},indent=2))
