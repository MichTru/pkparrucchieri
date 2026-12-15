function initBookingForm(form, query = '', allowLive = true) {
  const find = name => form.querySelector(name);
  const service = find('#servizio');
  const date = find('#giorno');
  const time = find('#fascia');
  const summary = find('#riepilogo');
  const phone = find('#telefono');
  const send = find('[type=submit]');
  const back = find('.booking-back');
  const steps = find('.booking-steps');
  const panels = [...form.querySelectorAll('[data-booking-stage]')];
  const people = find('.booking-people');
  const kindPanel = find('.booking-kind');
  const suggestedDays = find('.booking-dates');
  const slotStatus = find('.booking-slot-status');
  const dateActions = find('.calendar-actions');
  const dateButton = find('.booking-month');
  const dateLabel = date.closest('label');
  const demoContact = find('.demo-contact');
  const demoName = find('#demo-nome');
  const demoPhone = find('#demo-telefono');
  const photo = find('#foto-riferimento');
  const photoPreview = find('.booking-photo');
  const resultActions = find('.booking-result-actions');
  const longDate = new Intl.DateTimeFormat('it-IT',{dateStyle:'full',timeZone:'Europe/Rome'});
  const shortDate = new Intl.DateTimeFormat('it-IT',{weekday:'short',day:'numeric',month:'short',timeZone:'Europe/Rome'});
  let step = 0, live = false, sending = false, person = '', chosen = '', replace = '', completion = null, previewUrl = '';
  let requestId = '', requestKey = '';
  const kind = () => kindPanel.hidden ? 'servizio' : find('[name=tipo]:checked').value;
  const personName = id => pkDemo.team.find(item=>item.id===id)?.name || 'Chiunque sia disponibile';

  function makeButton(text,action) {
    const button = form.ownerDocument.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click',action);
    return button;
  }
  function message(value) {
    summary.textContent = value;
    summary.hidden = false;
    summary.focus();
  }
  function setStep(next,focus=false) {
    step=next;
    panels.forEach((panel,index)=>{panel.hidden=index!==step;});
    [...steps.children].forEach((item,index)=>{
      item.hidden=live&&index===1;
      if(index===step)item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    });
    back.hidden=step===0||!!completion;
    send.hidden=!!completion;
    send.disabled=sending;
    send.textContent=step===3?(live?'Invia richiesta':replace?'Conferma lo spostamento':'Conferma la prova'):step===2?'Vai al riepilogo':'Continua';
    summary.hidden=true;
    resultActions.hidden=true;
    if(focus)panels[step].querySelector('h3').focus();
  }
  function syncService() {
    kindPanel.hidden=live||!['colore','balayage'].includes(service.value);
    photo.disabled=kindPanel.hidden;
    person='';
    chosen='';
    renderPeople();
  }
  function renderPeople() {
    const empty = {id:'',name:'Chiunque sia disponibile',role:'Primo professionista libero'};
    const items = [empty,...pkDemo.people(service.value)].map(item=>{
      const button=makeButton('',()=>{
        person=item.id;
        chosen='';
        for(const node of people.children)node.setAttribute('aria-pressed',String(node===button));
      });
      const avatar=document.createElement('span');
      avatar.className='team-avatar';
      avatar.textContent=item.id?item.name.slice(0,1):'PK';
      avatar.setAttribute('aria-hidden','true');
      const detail=document.createElement('span');
      const name=document.createElement('strong');
      const role=document.createElement('small');
      name.textContent=item.name;
      role.textContent=item.role;
      detail.append(name,role);
      button.append(avatar,detail);
      button.setAttribute('aria-pressed',String(person===item.id));
      return button;
    });
    people.replaceChildren(...items);
  }
  function ranges(value=date.value) {
    return pkDemo.availability({date:value,service:service.value,kind:kind(),person,ignore:replace});
  }
  function firstOpen(from) {
    for(let offset=0;offset<120;offset++){
      const candidate=pkDemo.addDays(from,offset);
      if(candidate>date.max)break;
      const slots=ranges(candidate);
      if(slots.length)return {date:candidate,time:slots[0].time};
    }
    return null;
  }
  function setDate(value,slot='') {
    date.value=value;
    date.setCustomValidity(value && pkDemo.day(value).getUTCDay()===0?'Il salone è chiuso di domenica.':'');
    chosen=slot;
    for(const button of suggestedDays.children)button.setAttribute('aria-pressed',String(button.value===value));
    renderSlots();
  }
  function renderDates() {
    const buttons=[];
    for(let offset=0;buttons.length<10;offset++){
      const candidate=pkDemo.addDays(date.min,offset);
      if(pkDemo.day(candidate).getUTCDay()===0)continue;
      const button=makeButton(shortDate.format(pkDemo.day(candidate)),()=>setDate(candidate));
      button.value=candidate;
      buttons.push(button);
    }
    suggestedDays.replaceChildren(...buttons);
  }
  function renderSlots() {
    if(live)return;
    const slots=date.value&&date.checkValidity()?ranges():[];
    if(!slots.some(slot=>slot.time===chosen))chosen='';
    for(const period of form.querySelectorAll('.slots-period')){
      const morning=period.dataset.period==='Mattina';
      const choices=slots.filter(slot=>(slot.time<'13:00')===morning);
      period.hidden=!choices.length;
      const area=period.querySelector('.booking-slot-grid');
      area.replaceChildren(...choices.map(slot=>{
        const button=makeButton(slot.time,()=>{
          chosen=slot.time;
          form.querySelectorAll('.booking-slot-grid button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
          slotStatus.textContent='';
        });
        button.setAttribute('aria-pressed',String(slot.time===chosen));
        return button;
      }));
    }
    slotStatus.replaceChildren();
    if(slots.length)return;
    const alternative=firstOpen(date.value?pkDemo.addDays(date.value,1):date.min);
    slotStatus.append(date.value?'Nessun orario disponibile per questo giorno.':'Scegli un giorno per vedere gli orari.');
    if(alternative){
      const button=makeButton('Prova '+shortDate.format(pkDemo.day(alternative.date)),()=>setDate(alternative.date,alternative.time));
      button.className='button clean';
      slotStatus.append(' ',button);
    }
  }
  function resetPhoto() {
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    previewUrl='';
    photo.value='';
    photoPreview.hidden=true;
    photoPreview.removeAttribute('src');
  }
  function prepare(search) {
    const params=new URLSearchParams(search);
    completion=null;
    replace='';
    form.reset();
    resetPhoto();
    date.min=pkDemo.today();
    date.max=pkDemo.addDays(date.min,120);
    const existing=!live&&pkDemo.records().find(entry=>entry.id===params.get('modifica')&&entry.type==='booking');
    const preferred=existing?.service||params.get('servizio');
    const hasPreference=[...service.options].some(option=>option.value&&option.value===preferred);
    if(hasPreference)service.value=preferred;
    syncService();
    if(existing){
      replace=existing.id;
      const radio=form.querySelector('[name=tipo][value="'+existing.kind+'"]');
      if(radio)radio.checked=true;
      demoName.value=existing.name;
      demoPhone.value='333 000 0000';
      person=existing.person;
      renderPeople();
    }
    renderDates();
    setDate(existing?.date || (live?'':date.min),existing?.time || '');
    setStep(existing?2:hasPreference?(live?2:kindPanel.hidden?1:0):0);
  }
  function review() {
    const assigned=live?'':ranges().find(slot=>slot.time===chosen)?.person;
    const label=service.selectedOptions[0].text+(kind()==='consulenza'?' · Consulenza':'');
    const values={service:label,date:longDate.format(pkDemo.day(date.value)),time:live?time.value:chosen,person:personName(assigned),phone:live?phone.value:demoPhone.value};
    for(const [key,value] of Object.entries(values))find('[data-review="'+key+'"]').textContent=value;
    find('.review-person').hidden=live;
    find('[data-review-contact]').hidden=!(live||demoPhone.value);
    setStep(3,true);
  }

  form.noValidate=true;
  steps.hidden=false;
  suggestedDays.hidden=false;
  dateActions.hidden=false;
  find('.booking-slots').hidden=false;
  time.closest('label').hidden=true;
  dateLabel.hidden=true;
  demoContact.hidden=false;
  prepare(query);

  if(allowLive&&location.protocol!=='file:'){
    fetch('api/modalita',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(settings=>{
      if(!settings?.live||!form.isConnected)return;
      live=true;
      find('.booking-slots').hidden=true;
      dateActions.hidden=true;
      dateLabel.hidden=false;
      time.closest('label').hidden=false;
      find('#dati-contatto').hidden=false;
      demoContact.hidden=true;
      phone.required=true;
      kindPanel.hidden=true;
      find('#modalita').textContent='Giorno e fascia sono preferenze. Il salone ti richiama per confermare.';
      setStep(step===1||step===3?2:step);
    }).catch(()=>{});
  }

  service.addEventListener('change',syncService);
  photo.addEventListener('change',()=>{
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    const file=photo.files[0];
    if(!file?.type.startsWith('image/')){resetPhoto();return;}
    previewUrl=URL.createObjectURL(file);
    photoPreview.src=previewUrl;
    photoPreview.hidden=false;
  });
  date.addEventListener('input',()=>setDate(date.value));
  dateButton.addEventListener('click',()=>{
    dateLabel.hidden=!dateLabel.hidden;
    dateButton.setAttribute('aria-expanded',String(!dateLabel.hidden));
    if(!dateLabel.hidden){
      date.focus();
      try{date.showPicker?.();}catch{}
    }
  });
  find('.booking-first').addEventListener('click',()=>{
    const available=firstOpen(date.min);
    if(available)setDate(available.date,available.time);
    else slotStatus.textContent='Nessun orario di prova nei prossimi giorni.';
  });
  find('.demo-fill').addEventListener('click',()=>{
    demoName.value='Cliente demo';
    demoPhone.value='333 000 0000';
  });
  find('.booking-export').addEventListener('click',()=>{if(completion)pkDemo.calendar(completion);});
  back.addEventListener('click',()=>setStep(live&&step===2?0:step-1,true));
  const refreshSlots=()=>{if(form.isConnected&&step===2)renderSlots();};
  window.addEventListener('storage',event=>{if(event.key===pkDemo.key)refreshSlots();});
  window.addEventListener('pk-agenda-change',refreshSlots);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(sending||completion)return;
    if(step===0){if(service.reportValidity())setStep(live?2:1,true);return;}
    if(step===1){renderDates();renderSlots();setStep(2,true);return;}
    if(step===2){
      if(!date.reportValidity())return;
      if(live&&(!time.reportValidity()||!phone.reportValidity()))return;
      if(!live&&!chosen){slotStatus.textContent='Scegli un orario per continuare.';return;}
      review();
      return;
    }
    if(!live){
      if(!replace && (!demoName.value.trim()||demoPhone.value.replace(/\D/g,'').length<7)){
        message('Inserisci nome e un telefono di prova, oppure usa i dati di esempio.');
        if(!demoName.value.trim())demoName.focus();else demoPhone.focus();
        return;
      }
      sending=true;
      send.disabled=true;
      try{
        const entry=await pkDemo.book({id:replace,date:date.value,time:chosen,person,service:service.value,kind:kind(),label:service.selectedOptions[0].text,name:demoName.value.trim()||'Cliente demo'});
        if(!entry){
          setStep(2,true);
          chosen='';
          renderSlots();
          slotStatus.textContent='Questo orario di prova è appena diventato occupato. Scegline un altro.';
          return;
        }
        completion=entry;
        send.hidden=true;
        back.hidden=true;
        resultActions.hidden=false;
        message('Appuntamento di prova '+(replace?'spostato':'confermato')+' alle '+entry.time+' con '+personName(entry.person)+'. Nessuna prenotazione reale.');
      }catch{message('Non riesco a salvare la prova. Riprova.');}
      finally{sending=false;send.disabled=false;}
      return;
    }
    const fields={servizio:service.value,giorno:date.value,fascia:time.value,telefono:phone.value,sito:find('#sito').value};
    const key=JSON.stringify(fields);
    if(key!==requestKey){requestKey=key;requestId=crypto.randomUUID();}
    sending=true;
    send.disabled=true;
    try{
      const response=await fetch('api/appuntamenti',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:requestId,...fields})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.errore||'Invio non riuscito.');
      completion=data;
      send.hidden=true;
      back.hidden=true;
      message('Richiesta ricevuta. Il salone ti ricontatta per confermare. Riferimento: '+data.id+'.');
    }catch(error){message(error.message||'Invio non riuscito. Riprova o chiama PK.');}
    finally{sending=false;send.disabled=false;}
  });
  return prepare;
}

function activateBooking(root = document, query = location.search, allowLive = true) {
  const form=root.querySelector('#richiesta');
  if(!form)return;
  const dialog=root.querySelector('.booking-dialog');
  const prepare=initBookingForm(form,query,allowLive);
  if(!dialog||typeof dialog.showModal!=='function')return;
  let trigger;
  dialog.querySelector('.booking-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
  // Capture before the offline router takes the fallback link.
  root.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="appuntamento.html"]');
    if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target)return;
    event.preventDefault();
    trigger=link;
    prepare(new URL(link.href).search);
    dialog.showModal();
  },true);
}
activateBooking();
