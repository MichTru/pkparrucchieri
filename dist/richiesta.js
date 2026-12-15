function initBookingForm(form, query = '', allowLive = true) {
const service = form.querySelector('#servizio');
const date = form.querySelector('#giorno');
const time = form.querySelector('#fascia');
const summary = form.querySelector('#riepilogo');
const contact = form.querySelector('#dati-contatto');
const phone = form.querySelector('#telefono');
const mode = form.querySelector('#modalita');
const send = form.querySelector('button');
const now = new Date();
const retryIds = new Map();
let live = false;
let sending = false;
date.min = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(now);
date.max = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date(+now+120*86400000));
function prepare(query) {
  const preferred = new URLSearchParams(query).get('servizio');
  if (Array.from(service.options).some(option => option.value === preferred)) {
    service.value = preferred;
  }
  summary.hidden = true;
}
prepare(query);

if (allowLive && location.protocol !== 'file:') {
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
  const fields = {servizio:service.value,giorno:date.value,fascia:time.value,telefono:phone.value,sito:form.querySelector('#sito').value};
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

return prepare;
}

function activateBooking(root = document, query = location.search, allowLive = true) {
  const form = root.querySelector('#richiesta');
  if (!form) return;
  const dialog = root.querySelector('.booking-dialog');
  const prepare = initBookingForm(form, query, allowLive);
  if (!dialog || typeof dialog.showModal !== 'function') return;
  let trigger;
  dialog.querySelector('.booking-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => trigger?.focus({preventScroll:true}));
  // Capture before the offline router takes the fallback link.
  root.addEventListener('click', event => {
    const link = event.target.closest('a[href^="appuntamento.html"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
    event.preventDefault();
    trigger = link;
    prepare(new URL(link.href).search);
    dialog.showModal();
  }, true);
}
activateBooking();
