function initBookingForm(form, query = '', allowLive = true) {
  const service = form.querySelector('#servizio');
  const date = form.querySelector('#giorno');
  const time = form.querySelector('#fascia');
  const summary = form.querySelector('#riepilogo');
  const contact = form.querySelector('#dati-contatto');
  const phone = form.querySelector('#telefono');
  const mode = form.querySelector('#modalita');
  const send = form.querySelector('[type=submit]');
  const back = form.querySelector('.booking-back');
  const steps = form.querySelector('.booking-steps');
  const panels = [...form.querySelectorAll('[data-booking-stage]')];
  const suggestedDays = form.querySelector('.booking-dates');
  const romeDate = new Intl.DateTimeFormat('sv-SE', { timeZone:'Europe/Rome' });
  const longDate = new Intl.DateTimeFormat('it-IT', { dateStyle:'full', timeZone:'Europe/Rome' });
  const shortDate = new Intl.DateTimeFormat('it-IT', { weekday:'short', day:'numeric', month:'short', timeZone:'Europe/Rome' });
  const retryIds = new Map();
  let step = 0;
  let live = false;
  let sending = false;
  let completed = false;

  function calendarDay(value) {
    return new Date(value + 'T12:00Z');
  }
  function updateDates() {
    date.min = romeDate.format(new Date());
    const first = calendarDay(date.min);
    date.max = romeDate.format(new Date(+first + 120*86400000));
    let offset = 0;
    const buttons = [];
    while (buttons.length < 3) {
      const day = new Date(+first + offset++ * 86400000);
      if (day.getUTCDay() === 0) continue;
      const button = form.ownerDocument.createElement('button');
      button.type = 'button';
      button.value = romeDate.format(day);
      button.textContent = shortDate.format(day);
      button.addEventListener('click', () => {
        date.value = button.value;
        date.dispatchEvent(new Event('input', { bubbles:true }));
      });
      buttons.push(button);
    }
    suggestedDays.replaceChildren(...buttons);
    validateDate();
  }
  function validateDate() {
    date.setCustomValidity(date.value && calendarDay(date.value).getUTCDay() === 0
      ? 'Il salone è chiuso di domenica. Scegli un altro giorno.' : '');
    [...suggestedDays.children].forEach(button => button.setAttribute('aria-pressed', String(button.value === date.value)));
  }
  function refreshButton() {
    send.disabled = sending || completed;
    send.textContent = sending ? 'Invio in corso…' : completed ? (live ? 'Richiesta ricevuta' : 'Prova completata')
      : step < 2 ? (step === 0 ? 'Continua' : 'Vai al riepilogo') : live ? 'Invia richiesta' : 'Simula la richiesta';
    back.disabled = sending;
  }
  function showStep(next, focus = false) {
    step = next;
    panels.forEach((panel,index) => { panel.hidden = index !== step; });
    [...steps.children].forEach((item,index) => {
      if (index === step) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    });
    back.hidden = step === 0;
    summary.hidden = true;
    refreshButton();
    if (focus) panels[step].querySelector('h3').focus();
  }
  function prepare(search) {
    const preferred = new URLSearchParams(search).get('servizio');
    const hasPreference = [...service.options].some(option => option.value && option.value === preferred);
    if (hasPreference) service.value = preferred;
    else if (completed) service.value = '';
    if (completed) {
      date.value = '';
      time.value = '';
      phone.value = '';
      completed = false;
    }
    updateDates();
    showStep(hasPreference ? 1 : 0);
  }
  function showMessage(message) {
    summary.textContent = message;
    summary.hidden = false;
    summary.focus();
  }
  function showReview() {
    const values = {service:service.selectedOptions[0].text, date:longDate.format(calendarDay(date.value)), time:time.value, phone:phone.value};
    for (const [key,value] of Object.entries(values)) form.querySelector('[data-review="'+key+'"]').textContent = value;
    form.querySelector('[data-review-contact]').hidden = !live;
    showStep(2,true);
  }

  form.noValidate = true;
  steps.hidden = false;
  suggestedDays.hidden = false;
  prepare(query);
  if (allowLive && location.protocol !== 'file:') {
    fetch('api/modalita', { cache:'no-store' }).then(response => response.ok ? response.json() : null).then(settings => {
      if (!settings?.live || !form.isConnected) return;
      live = true;
      contact.hidden = false;
      phone.required = true;
      mode.textContent = 'Giorno e fascia sono preferenze. Il salone ti richiama per confermare.';
      if (step === 2) showStep(1);
      refreshButton();
    }).catch(() => {});
  }

  date.addEventListener('input',validateDate);
  back.addEventListener('click', () => {
    completed = false;
    showStep(step - 1,true);
  });
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (sending || completed) return;
    if (step === 0) {
      if (service.reportValidity()) showStep(1,true);
      return;
    }
    validateDate();
    if (step === 1) {
      if (date.reportValidity() && time.reportValidity() && (!live || phone.reportValidity())) showReview();
      return;
    }
    if (!live) {
      completed = true;
      refreshButton();
      showMessage('Simulazione completata. Nessuna richiesta inviata.');
      return;
    }

    const fields = {servizio:service.value,giorno:date.value,fascia:time.value,telefono:phone.value,sito:form.querySelector('#sito').value};
    const key = JSON.stringify(fields);
    if (!retryIds.has(key)) retryIds.set(key,crypto.randomUUID());
    sending = true;
    refreshButton();
    try {
      const response = await fetch('api/appuntamenti', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:retryIds.get(key),...fields})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.errore || 'Invio non riuscito.');
      completed = true;
      showMessage('Richiesta ricevuta. Il salone ti ricontatta per confermare. Riferimento: '+data.id+'.');
    } catch (error) {
      showMessage(error.message || 'Invio non riuscito. Riprova o chiama PK.');
    } finally {
      sending = false;
      refreshButton();
    }
  });
  return prepare;
}

function activateBooking(root = document, query = location.search, allowLive = true) {
  const form = root.querySelector('#richiesta');
  if (!form) return;
  const dialog = root.querySelector('.booking-dialog');
  const prepare = initBookingForm(form,query,allowLive);
  if (!dialog || typeof dialog.showModal !== 'function') return;
  let trigger;
  dialog.querySelector('.booking-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => trigger?.focus({preventScroll:true}));
  // Capture before the offline router takes the fallback link.
  root.addEventListener('click',event => {
    const link = event.target.closest('a[href^="appuntamento.html"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
    event.preventDefault();
    trigger = link;
    prepare(new URL(link.href).search);
    dialog.showModal();
  },true);
}
activateBooking();
