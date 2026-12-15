const pkDemo = (() => {
  const key = 'pk-agenda-demo-v2';
  const fallback = [];
  const team = [
    {id:'andrea',name:'Andrea',category:'uomo',role:'Taglio uomo'},
    {id:'elena',name:'Elena',category:'donna',role:'Taglio e styling'},
    {id:'sofia',name:'Sofia',category:'donna',role:'Colore e trattamenti'}
  ];
  const times = ['09:00','10:00','11:30','14:00','15:30','17:00','18:00'];
  const dateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'});
  const clockFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const durations = {'taglio-uomo':30,'taglio-donna':45,'acconciatura':60,'colore':90,'balayage':120,'cheratina':90};
  function day(value) { return new Date(value+'T12:00Z'); }
  function today() { return dateFormat.format(new Date()); }
  function addDays(value,amount) { return dateFormat.format(new Date(+day(value)+amount*86400000)); }
  function records() {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return Array.isArray(parsed) ? parsed : [...fallback];
    } catch { return [...fallback]; }
  }
  function save(list) {
    fallback.splice(0,fallback.length,...list);
    try { localStorage.setItem(key,JSON.stringify(list)); } catch {}
    window.dispatchEvent(new Event('pk-agenda-change'));
  }
  function minutes(value) {
    const [hour,minute] = value.split(':').map(Number);
    return hour*60+minute;
  }
  function duration(service,kind) { return kind==='consulenza' ? 20 : (durations[service] || 45); }
  function people(service) {
    return team.filter(person => person.category === (service === 'taglio-uomo' ? 'uomo' : 'donna'));
  }
  function availability({date,service,kind,person,ignore}) {
    if (!date || date<today() || day(date).getUTCDay()===0) return [];
    const candidates = people(service).filter(item=>!person || item.id===person);
    const occupied = records().filter(entry=>entry.id!==ignore&&entry.date===date);
    const session = duration(service,kind);
    const now = date===today()?clockFormat.format(new Date()):'';
    return times.flatMap(time=>{
      const start = minutes(time);
      if (time<=now || start+session>20*60) return [];
      const free = candidates.find(item=>!occupied.some(entry=>
        entry.person===item.id && start<minutes(entry.time)+entry.duration && minutes(entry.time)<start+session));
      return free ? [{time,person:free.id}] : [];
    });
  }
  async function transaction(operation) {
    return navigator.locks?.request ? navigator.locks.request(key,operation) : operation();
  }
  async function book(input) {
    return transaction(()=>{
      const available = availability({...input,ignore:input.id}).find(slot=>slot.time===input.time);
      if (!available) return null;
      const list = records();
      if (input.id && !list.some(entry=>entry.id===input.id&&entry.type==='booking')) return null;
      const entry = {
        id:input.id || crypto.randomUUID(),date:input.date,time:input.time,service:input.service,
        label:input.label,kind:input.kind,person:available.person,duration:duration(input.service,input.kind),
        name:input.name,type:'booking'
      };
      save([...list.filter(row=>row.id!==entry.id),entry]);
      return entry;
    });
  }
  async function cancel(id) { return transaction(()=>save(records().filter(row=>row.id!==id))); }
  async function block(date,time,person) {
    return transaction(()=>{
      const list = records();
      if (!date || date<today() || day(date).getUTCDay()===0 || !times.includes(time) || !team.some(item=>item.id===person)) return false;
      const start = minutes(time);
      if (list.some(row=>row.date===date&&row.person===person&&start<minutes(row.time)+row.duration&&minutes(row.time)<start+60)) return false;
      save([...list,{id:crypto.randomUUID(),date,time,person,duration:60,type:'block'}]);
      return true;
    });
  }
  function calendar(entry) {
    const local = new Date(entry.date+'T'+entry.time+':00Z');
    const offsetName = new Intl.DateTimeFormat('en',{timeZone:'Europe/Rome',timeZoneName:'shortOffset'}).formatToParts(local).find(p=>p.type==='timeZoneName').value;
    const match = offsetName.match(/GMT([+-])(\d+)(?::(\d{2}))?/);
    const offset = match ? (Number(match[2])*60+Number(match[3]||0))*(match[1]==='-'?-1:1) : 0;
    const start = +local-offset*60000;
    const stamp = time=>new Date(time).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
    const value = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PK//Demo appuntamenti//IT','BEGIN:VEVENT','UID:'+entry.id+'@pk-demo','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),'DTEND:'+stamp(start+entry.duration*60000),'SUMMARY:Prova PK Parrucchieri','DESCRIPTION:Appuntamento dimostrativo. Nessuna prenotazione reale.','END:VEVENT','END:VCALENDAR',''].join('\r\n');
    const url = URL.createObjectURL(new Blob([value],{type:'text/calendar'}));
    const a = document.createElement('a');
    a.href=url;
    a.download='PK-appuntamento-demo.ics';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  return {key,team,times,today,day,addDays,duration,people,availability,records,book,cancel,block,calendar};
})();

function activateAgenda(root=document) {
  const board=root.querySelector('.agenda-board');
  if(!board)return;
  const entries=board.querySelector('.agenda-entries');
  const empty=board.querySelector('.agenda-empty');
  const form=board.querySelector('.agenda-block-form');
  const status=board.querySelector('.agenda-status');
  const dayFormat=new Intl.DateTimeFormat('it-IT',{dateStyle:'full',timeZone:'Europe/Rome'});
  form.elements.date.min=pkDemo.today();
  form.elements.date.value=pkDemo.today();
  form.elements.time.replaceChildren(...pkDemo.times.map(value=>new Option(value,value)));
  form.elements.person.replaceChildren(...pkDemo.team.map(person=>new Option(person.name+' · esempio',person.id)));
  function action(label,fn){
    const button=document.createElement('button');
    button.type='button';
    button.className='button clean';
    button.textContent=label;
    button.addEventListener('click',fn);
    return button;
  }
  function paint(){
    if(!board.isConnected)return;
    const records=pkDemo.records().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    empty.hidden=!!records.length;
    entries.replaceChildren(...records.map(entry=>{
      const card=document.createElement('article');
      card.className='agenda-card';
      const heading=document.createElement('h3');
      heading.textContent=entry.type==='block'?'Orario occupato':entry.label+(entry.kind==='consulenza'?' · Consulenza':'');
      const text=document.createElement('p');
      const person=pkDemo.team.find(item=>item.id===entry.person)?.name;
      text.textContent=dayFormat.format(pkDemo.day(entry.date))+' · '+entry.time+' · '+person+(entry.name?' · '+entry.name:'');
      const controls=document.createElement('div');
      if(entry.type==='booking'){
        const edit=document.createElement('a');
        edit.className='button clean';
        edit.href='appuntamento.html?modifica='+encodeURIComponent(entry.id);
        edit.textContent='Sposta';
        controls.append(edit,action('Calendario',()=>pkDemo.calendar(entry)));
      }
      controls.append(action(entry.type==='block'?'Liberalo':'Annulla',async()=>{
        if(entry.type==='booking'&&!confirm('Annullare questo appuntamento di prova?'))return;
        await pkDemo.cancel(entry.id);
        status.textContent=entry.type==='block'?'Orario liberato.':'Appuntamento di prova annullato.';
      }));
      card.append(heading,text,controls);
      return card;
    }));
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const saved=await pkDemo.block(form.elements.date.value,form.elements.time.value,form.elements.person.value);
    status.textContent=saved?'Orario di prova occupato.':'Impossibile occupare questo orario. Scegli un altro giorno o un’altra fascia.';
  });
  window.addEventListener('pk-agenda-change',paint);
  window.addEventListener('storage',event=>{if(event.key===pkDemo.key)paint();});
  paint();
}
activateAgenda();
