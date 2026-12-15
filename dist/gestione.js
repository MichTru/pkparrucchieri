const form = document.querySelector('form');
const code = document.querySelector('#codice');
const statusFilter = document.querySelector('#stato');
const result = document.querySelector('#esito');
const list = document.querySelector('ul');
let token = '';

async function call(method='GET', data) {
  const request = await fetch('api/gestione?stato='+statusFilter.value, {
    method,
    headers: {Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:data ? JSON.stringify(data) : undefined
  });
  const result = await request.json();
  if (!request.ok) throw new Error(result.errore || 'Impossibile aggiornare le richieste.');
  return result;
}
function action(text, method, data) {
  const button = document.createElement('button');
  button.className = 'button clean';
  button.textContent = text;
  button.addEventListener('click',async ()=>{
    if (method === 'DELETE' && !confirm('Cancellare definitivamente questa richiesta?')) return;
    button.disabled = true;
    try {
      await call(method,data);
      await refresh();
    } catch (error) {
      result.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  return button;
}
function row(entry) {
  const row = document.createElement('li');
  const description = document.createElement('p');
  const phone = document.createElement('a');
  const controls = document.createElement('div');
  description.textContent = entry.servizio+' · '+entry.giorno+' · '+entry.fascia+' · '+entry.stato;
  phone.href = 'tel:'+entry.recapito;
  phone.textContent = entry.recapito;
  if (entry.stato === 'nuova') controls.append(
    action('Segna confermata','PATCH',{id:entry.id,stato:'confermata'}),
    action('Chiudi richiesta','PATCH',{id:entry.id,stato:'chiusa'})
  );
  controls.append(action('Elimina','DELETE',{id:entry.id}));
  row.append(description,phone,controls);
  return row;
}
async function refresh() {
  list.replaceChildren();
  const {richieste} = await call();
  list.replaceChildren(...richieste.map(row));
  result.textContent = richieste.length+' richieste.';
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  token = code.value || token;
  code.value = '';
  code.required = false;
  try {
    await refresh();
  } catch (error) {
    token = '';
    code.required = true;
    result.textContent = error.message;
  }
});
