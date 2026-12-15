const form = document.querySelector('#richiesta');
const service = document.querySelector('#servizio');
const date = document.querySelector('#giorno');
const time = document.querySelector('#fascia');
const summary = document.querySelector('#riepilogo');
const contact = document.querySelector('#dati-contatto');
const phone = document.querySelector('#telefono');
const mode = document.querySelector('#modalita');
const send = form.querySelector('button');
const now = new Date();
const retryIds = new Map();
let live = false;
let sending = false;
date.min = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(now);
date.max = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date(+now+120*86400000));
const preselected = new URLSearchParams(location.search).get('servizio');
if (Array.from(service.options).some(option => option.value === preselected)) service.value = preselected;

if (location.protocol !== 'file:' && !location.pathname.endsWith('anteprima-offline.html')) {
  fetch('api/modalita', { cache:'no-store' }).then(response => response.ok ? response.json() : null).then(settings => {
    if (!settings?.live || !form.isConnected) return;
    live = true;
    contact.hidden = false;
    phone.required = true;
    mode.textContent = 'Il salone ti richiama per confermare giorno e orario.';
    send.textContent = 'Invia richiesta';
  }).catch(() => {});
}

form.addEventListener('input', () => {
  summary.hidden = true;
  date.setCustomValidity(date.value && new Date(date.value + 'T12:00Z').getUTCDay() === 0
    ? 'Il salone è chiuso di domenica. Scegli un altro giorno.' : '');
});
function showMessage(message) {
  summary.textContent = message;
  summary.hidden = false;
  summary.focus();
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending) return;
  const day = new Intl.DateTimeFormat('it-IT', { dateStyle:'full', timeZone:'Europe/Rome' })
    .format(new Date(date.value + 'T12:00Z'));
  const details = service.selectedOptions[0].text + ' · ' + day + ' · ' + time.value.toLowerCase();
  if (!live) {
    showMessage(details+'. Simulazione completata. Nessuna richiesta inviata.');
    return;
  }
  const fields = {servizio:service.value,giorno:date.value,fascia:time.value,telefono:phone.value,sito:document.querySelector('#sito').value};
  const key = JSON.stringify(fields);
  if (!retryIds.has(key)) retryIds.set(key,crypto.randomUUID());
  sending = true;
  send.disabled = true;
  send.textContent = 'Invio in corso…';
  try {
    const response = await fetch('api/appuntamenti', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:retryIds.get(key),...fields})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.errore || 'Invio non riuscito.');
    form.reset();
    showMessage('Richiesta ricevuta · '+details+'. Il salone ti ricontatta per confermare. Riferimento: '+data.id+'.');
  } catch (error) {
    showMessage(error.message || 'Invio non riuscito. Riprova o chiama PK.');
  } finally {
    sending = false;
    send.disabled = false;
    send.textContent = 'Invia richiesta';
  }
});
