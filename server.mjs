import { createServer } from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const port = Number(process.env.PORT || 8080);
const token = process.env.PK_ADMIN_TOKEN || '';
if (token && token.length < 24) throw new Error('PK_ADMIN_TOKEN deve avere almeno 24 caratteri');
const demo = !token;
const storage = resolve(process.env.PK_DATA_DIR || 'data');
await mkdir(storage, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(storage, 'appuntamenti.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS richieste (
    id TEXT PRIMARY KEY, created_at TEXT NOT NULL, servizio TEXT NOT NULL,
    giorno TEXT NOT NULL, fascia TEXT NOT NULL, recapito TEXT NOT NULL,
    stato TEXT NOT NULL DEFAULT 'nuova'
  );
  CREATE INDEX IF NOT EXISTS richieste_recenti ON richieste(created_at, recapito);
`);
const get = db.prepare('SELECT * FROM richieste WHERE id = ?');
const insert = db.prepare('INSERT OR IGNORE INTO richieste(id,created_at,servizio,giorno,fascia,recapito) VALUES(?,?,?,?,?,?)');
const recent = db.prepare('SELECT count(*) AS total FROM richieste WHERE created_at > ? AND recapito = ?');
const list = db.prepare("SELECT * FROM richieste WHERE stato = ? ORDER BY created_at DESC LIMIT 100");
const change = db.prepare("UPDATE richieste SET stato = ? WHERE id = ? AND stato = 'nuova'");
const purge = db.prepare("DELETE FROM richieste WHERE id = ?");
const services = new Set(['taglio-uomo','taglio-donna','acconciatura','colore','balayage','cheratina']);
const times = new Set(['Mattina','Primo pomeriggio','Tardo pomeriggio']);
const states = new Set(['nuova','confermata','chiusa']);
const files = new Set(['index.html','uomo.html','donna.html','contatti.html','salone.html','lavori.html','appuntamento.html','stile.css','motion.js','richiesta.js','agenda-demo.js','agenda-demo.html','gestione.html','gestione.js','politica-dati.html']);
const mime = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.gif':'image/gif','.woff':'font/woff' };

function json(res, code, payload) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
function hash(value) {
  return createHash('sha256').update(value).digest();
}
function authorized(req) {
  return !demo && timingSafeEqual(hash(req.headers.authorization || ''),hash('Bearer '+token));
}
async function body(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw new Error('JSON richiesto');
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (Buffer.byteLength(data) > 2500) throw new Error('Richiesta troppo grande');
  }
  const parsed = JSON.parse(data);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Richiesta non valida');
  return parsed;
}
function validDate(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(day+'T12:00Z');
  if (Number.isNaN(+parsed) || parsed.toISOString().slice(0,10) !== day || parsed.getUTCDay() === 0) return false;
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
  return day >= today && +parsed <= Date.now() + 121*86400000;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const server = createServer(async (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    const url = new URL(req.url,'http://localhost');
    const path = url.pathname;
    if (path === '/api/modalita' && req.method === 'GET') return json(res,200,{live:!demo});
    if (path === '/api/appuntamenti' && req.method === 'POST') {
      if (demo) return json(res,503,{errore:'Il servizio appuntamenti non è attivo.'});
      const {id,servizio,giorno,fascia,telefono,sito} = await body(req);
      const recapito = typeof telefono === 'string' && telefono.length <= 32 ? telefono.replace(/[\s()-]/g,'') : '';
      if (sito || typeof id !== 'string' || !uuid.test(id) || !services.has(servizio) || !validDate(giorno) || !times.has(fascia) || !/^\+?\d{7,15}$/.test(recapito)) {
        return json(res,400,{errore:'Controlla servizio, data, fascia e telefono.'});
      }
      const existing = get.get(id);
      if (existing) {
        const same = existing.servizio===servizio&&existing.giorno===giorno&&existing.fascia===fascia&&existing.recapito===recapito;
        return json(res,same?200:409,same?{id}:{errore:'Riferimento già utilizzato. Ricarica e riprova.'});
      }
      if (recent.get(new Date(Date.now()-3600000).toISOString(),recapito).total >= 5) {
        return json(res,429,{errore:'Troppe richieste per questo recapito. Riprova più tardi.'});
      }
      insert.run(id,new Date().toISOString(),servizio,giorno,fascia,recapito);
      return json(res,201,{id});
    }
    if (path === '/api/gestione') {
      if (!authorized(req)) return json(res,401,{errore:'Codice di accesso non valido.'});
      if (req.method === 'GET') {
        const state = url.searchParams.get('stato') || 'nuova';
        if (!states.has(state)) return json(res,400,{errore:'Stato non valido.'});
        return json(res,200,{richieste:list.all(state)});
      }
      if (req.method === 'PATCH' || req.method === 'DELETE') {
        const {id,stato} = await body(req);
        if (typeof id !== 'string' || !uuid.test(id)) return json(res,400,{errore:'Riferimento non valido.'});
        if (req.method === 'DELETE') return json(res,purge.run(id).changes?200:404,{ok:true});
        if (stato !== 'confermata' && stato !== 'chiusa') return json(res,400,{errore:'Stato non valido.'});
        return change.run(stato,id).changes ? json(res,200,{ok:true}) : json(res,409,{errore:'Richiesta già aggiornata o rimossa.'});
      }
      return json(res,405,{errore:'Metodo non disponibile.'});
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res,405,{errore:'Metodo non disponibile.'});
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!files.has(file) && !/^media\/(?:[a-z0-9-]+\.webp|logo\.jpg|salone-loop\.gif|(?:bodoni-(?:Regular|Regular_Italic)|oswald-bold)\.woff)$/.test(file)) return json(res,404,{errore:'Pagina non trovata.'});
    const bytes = await readFile(join(root,file));
    res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':bytes.length,'Cache-Control':file.startsWith('media/')?'public, max-age=86400':'no-cache'});
    res.end(req.method==='HEAD'?undefined:bytes);
  } catch (error) {
    if (error.code === 'ENOENT') return json(res,404,{errore:'Pagina non trovata.'});
    if (error instanceof SyntaxError || /JSON richiesto|Richiesta non valida|Richiesta troppo grande/.test(error.message)) return json(res,400,{errore:'Richiesta non valida.'});
    console.error(error.code || error.name);
    json(res,500,{errore:'Servizio momentaneamente non disponibile. Riprova o chiama PK.'});
  }
});
server.requestTimeout = 15000;
server.listen(port,()=>console.log('PK in ascolto sulla porta '+port+' ('+(demo?'demo':'appuntamenti attivi')+')'));
