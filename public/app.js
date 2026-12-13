'use strict';
const app=document.getElementById('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PROF=['IT маманы','Кәсіпкер','Инженер','Дәрігер','Заңгер','Журналист','Дизайнер','Студент','Басқа'];
const ST={sent:['Жіберілді',''],accepted:['Маман қабылдады','warn'],confirmed:['Күні бекітілді','ok'],completed:['Өтті','ok'],declined:['Маман бас тартты','bad'],cancelled:['Бас тартылды','bad']};
const AP={pending:'Мектеп рұқсатын күтуде',approved:'Мектеп рұқсат берді',rejected:'Мектеп рұқсат бермеді',not_required:'Мектеп рұқсаты талап етілмейді'};
let token=localStorage.getItem('gc_token'),me=null;
const fmt=s=>s?new Date(s).toLocaleString(lang==='ru'?'ru-RU':'kk-KZ',{dateStyle:'medium',timeStyle:'short'}):'';
function toast(m,err){const t=document.getElementById('toast');t.textContent=tr(m);t.className='show'+(err?' err':'');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',3500)}
async function api(p,m='GET',b){
  const r=await fetch('/api'+p,{method:m,headers:{'Content-Type':'application/json','x-token':token||''},body:b?JSON.stringify(b):undefined});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Қате орын алды');return d;
}
const home=()=>({teacher:'#/teacher',expert:'#/expert',admin:'#/admin'}[me&&me.role]||'#/login');
function nav(){
  const L=[['#/','Басты'],['#/students','Оқушыларға'],['#/catalog','Каталог']];
  if(me)L.push([home(),{teacher:'Мұғалім кабинеті',expert:'Маман кабинеті',admin:'Әкімші'}[me.role]]);
  document.getElementById('nav').innerHTML=L.map(([h,t])=>`<a href="${h}" class="${location.hash===h?'on':''}">${t}</a>`).join('')+
    (me?'<button data-a="out">Шығу</button>':'<a href="#/login">Кіру</a>')+`<button data-a="lang">${lang==='ru'?'ҚАЗ':'РУС'}</button>`;
}
const need=role=>{if(!me){location.hash='#/login';return false}if(role&&me.role!==role){location.hash=home();return false}return true};
const badge=(t,c='')=>`<span class="badge ${c}">${esc(t)}</span>`;

const V={
home(){return `<section class="hero"><div>
 <h1>Мамандықты кітаптан емес, маманнан үйреніңіз</h1>
 <p>Guest Class мұғалімдерді жергілікті мамандармен байланыстырады: маман сыныпқа келіп, өз жұмысы туралы айтады. Сұраныс, күнді келісу және мектеп рұқсаты бір жерде жүреді.</p>
 <div class="acts"><a class="btn" href="#/catalog">Мамандарды қарау</a><a class="btn ghost" href="#/register">Тіркелу</a></div></div>
 <ol class="flow"><li>Мұғалім маман таңдап, сұраныс жібереді<small>Сынып, тақырып, 3 уақытқа дейін</small></li>
 <li>Маман өзіне ыңғайлы күнді таңдайды<small>Немесе бас тартады</small></li>
 <li>Мектеп әкімшісі сілтеме арқылы рұқсат береді<small>Тіркелу қажет емес</small></li>
 <li>Кездесу өтіп, мұғалім пікір қалдырады<small>Өткен кездесулер саны есептеледі</small></li></ol></section>
 <section class="grid"><div class="card"><h3>Мұғалімге</h3><p class="muted">Маман іздеп, WhatsApp-та ұзақ келісудің орнына, бір форма толтырыңыз. Статусты кабинеттен көресіз.</p></div>
 <div class="card"><h3>Маманға</h3><p class="muted">Қай сыныпқа, қандай тақырыпқа шақырылғаныңызды алдын ала көресіз. Профиліңіз тек сіз келіскенде жарияланады.</p></div>
 <div class="card tint"><h3>Құпиялылық</h3><p>Біз оқушылардың аты-жөнін, телефонын, суретін жинамаймыз. Тек сынып белгісі мен оқушылар саны.</p></div></section>`},
students(){return `<h1>Оқушыларға</h1><p>Оқушылар платформада тіркелмейді. Маманды сыныпқа мұғалімің шақырады, ал сен кездесуде өз сұрағыңды қоясың.</p>
 <div class="grid"><div class="card"><h3>Қалай өтеді</h3><p class="muted">Маман сыныпқа келіп, өз жұмысы, оқу жолы және күнделікті тапсырмалары туралы айтады. Соңында сұрақтар қойылады.</p></div>
 <div class="card"><h3>Кімді көргің келеді?</h3><p class="muted">Каталогтан қызық мамандықты тауып, мұғалімге айт.</p><a class="btn ghost" href="#/catalog">Каталогты ашу</a></div>
 <div class="card tint"><h3>Деректерің қорғалған</h3><p>Сайтқа аты-жөніңді, телефоныңды немесе суретіңді енгізудің қажеті жоқ.</p></div></div>`},
async catalog(){
  const list=await api('/experts');
  app.innerHTML=`<h1>Мамандар каталогы</h1><div class="row sp" style="margin-top:0"><select id="fp" aria-label="Мамандық"><option value="">Барлық мамандық</option>${PROF.map(p=>`<option value="${p}">${p}</option>`).join('')}</select>
  <input id="fq" type="search" placeholder="Тақырып немесе ұйым бойынша іздеу" aria-label="Іздеу"></div><div class="grid sp" id="list"></div>`;
  const draw=()=>{const p=fp.value,q=fq.value.toLowerCase();
   const r=list.filter(e=>(!p||e.profession===p)&&(!q||(e.name+e.org+e.topics.join()+e.bio).toLowerCase().includes(q)));
   document.getElementById('list').innerHTML=r.length?r.map(e=>`<article class="card"><div class="row">${badge(e.profession||'Маман')}${e.demo||e.test?badge('ТЕСТ','test'):''}</div>
   <h3 style="margin-top:10px">${esc(e.name)}</h3><p class="muted">${esc(e.org)}</p><p>${esc(e.bio)}</p>
   <p class="muted">${e.topics.map(esc).join(', ')}</p>${e.demo?'<p class="muted">Үлгі профильге сұраныс жіберілмейді.</p>':`<a class="btn sm" href="#/request/${e.id}">Сабаққа шақыру</a>`}</article>`).join('')
   :'<div class="card tint"><h3>Әзірге мамандар жоқ</h3><p>Маман болсаңыз, <a href="#/register">тіркеліңіз</a>: профиль әкімші тексергеннен кейін көрінеді.</p></div>'};
  fp.onchange=draw;fq.oninput=draw;draw();
},
login(){return `<h1>Кіру</h1><form data-f="login"><label>Email<input name="email" type="email" required autocomplete="email"></label>
 <label>Құпия сөз<input name="password" type="password" required autocomplete="current-password"></label><button class="btn">Кіру</button>
 <p class="muted">Аккаунт жоқ па? <a href="#/register">Тіркелу</a></p></form>`},
register(){return `<h1>Тіркелу</h1><form data-f="register"><label>Сіз кімсіз?<select name="role"><option value="teacher">Мұғалім</option><option value="expert">Маман</option></select></label>
 <label>Аты-жөні<input name="name" required maxlength="80" autocomplete="name"></label>
 <label>Мектеп (мұғалімдер үшін)<input name="school" maxlength="120"></label>
 <label>Email<input name="email" type="email" required autocomplete="email"></label>
 <label>Құпия сөз (кемінде 8 таңба)<input name="password" type="password" minlength="8" required autocomplete="new-password"></label><button class="btn">Тіркелу</button></form>`},
async request(id){
  if(!need('teacher'))return;const e=(await api('/experts')).find(x=>x.id===id);
  if(!e){app.innerHTML='<h1>Маман табылмады</h1><a href="#/catalog">Каталогқа оралу</a>';return}
  app.innerHTML=`<h1>Сабаққа шақыру</h1><div class="card tint sp" style="max-width:560px;margin-top:0"><strong>${esc(e.name)}</strong><div class="muted">${esc(e.profession)}, ${esc(e.org)}</div></div>
  <form class="sp" data-f="request"><input type="hidden" name="expertId" value="${e.id}">
  <label>Мектеп<input name="school" required maxlength="120" value="${esc(me.school||'')}"></label>
  <label>Сынып (мысалы, 9Б)<input name="classLabel" required maxlength="30"></label>
  <label>Оқушылар саны<select name="studentRange"><option>15-ке дейін</option><option selected>16–25</option><option>26–35</option><option>35-тен көп</option></select></label>
  <label>Сабақ тақырыбы<input name="topic" required maxlength="150"></label>
  <label>Қолайлы уақыт 1<input type="datetime-local" name="slot1" required></label><label>Қолайлы уақыт 2 (міндетті емес)<input type="datetime-local" name="slot2"></label>
  <label>Қолайлы уақыт 3 (міндетті емес)<input type="datetime-local" name="slot3"></label>
  <label>Маманға хабарлама<textarea name="message" maxlength="500"></textarea></label>
  <p class="muted">Оқушылардың аты-жөнін, телефонын немесе суретін жазбаңыз.</p><button class="btn">Сұраныс жіберу</button></form>`;
},
async teacher(){
  if(!need('teacher'))return;const rs=await api('/requests');
  app.innerHTML=`<h1>Мұғалім кабинеті</h1><a class="btn" href="#/catalog">Жаңа сұраныс</a><h2 class="sp">Менің сұраныстарым</h2>`+(rs.length?`<div class="grid">${rs.map(r=>`<article class="card">
  <div class="row">${badge(...ST[r.status])}${badge(AP[r.approval],r.approval==='approved'?'ok':r.approval==='rejected'?'bad':'warn')}</div>
  <h3 style="margin-top:10px">${esc(r.topic)}</h3><p class="muted">${esc(r.expertName)}, ${esc(r.classLabel)} сынып, ${esc(r.school)}</p>
  <p>${r.confirmedSlot?'Кездесу: '+fmt(r.confirmedSlot):'Ұсынылған уақыт: '+r.slots.map(fmt).join('; ')}</p>
  ${r.approval==='pending'&&!['declined','cancelled'].includes(r.status)?`<p class="muted">Осы сілтемені мектеп әкімшісіне жіберіңіз:</p><input readonly value="${location.origin}/#/approve/${r.approvalToken}" onfocus="this.select()"><button class="btn ghost sm" style="margin-top:8px" data-a="copy" data-v="${location.origin}/#/approve/${r.approvalToken}">Сілтемені көшіру</button>`:''}
  ${['sent','accepted','confirmed'].includes(r.status)?`<div class="sp"><button class="btn danger sm" data-a="act" data-id="${r.id}" data-act="cancel">Сұранысты болдырмау</button></div>`:''}
  ${r.status==='completed'&&!r.feedback?`<form data-f="feedback" class="sp"><input type="hidden" name="id" value="${r.id}"><label>Кездесу қалай өтті?<select name="rating"><option value="5">5, өте жақсы</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option></select></label><label>Пікір<textarea name="comment" maxlength="300"></textarea></label><button class="btn sm">Пікірді жіберу</button></form>`:''}
  ${r.feedback?`<p class="muted">Бағаңыз: ${r.feedback.rating}/5</p>`:''}</article>`).join('')}</div>`:'<div class="card tint"><p>Әзірге сұраныс жоқ. Каталогтан маман таңдаңыз.</p></div>');
},
async expert(){
  if(!need('expert'))return;const [e,rs]=await Promise.all([api('/expert/me'),api('/requests')]);
  const st=!e.profession?badge('Профильді толтырыңыз','warn'):e.approved?badge('Профиль расталған','ok'):badge('Әкімші тексеруін күтуде','warn');
  app.innerHTML=`<h1>Маман кабинеті</h1><div class="row">${st}${e.approved&&!e.consent?badge('Каталогта жасырын','warn'):''}</div>
  <h2 class="sp">Сұраныстар</h2>`+(rs.length?`<div class="grid">${rs.map(r=>`<article class="card"><div class="row">${badge(...ST[r.status])}${badge(AP[r.approval],r.approval==='approved'?'ok':r.approval==='rejected'?'bad':'warn')}</div>
  <h3 style="margin-top:10px">${esc(r.topic)}</h3><p class="muted">${esc(r.teacherName)}, ${esc(r.school)}, ${esc(r.classLabel)} сынып, ${esc(r.studentRange)} оқушы</p>
  ${r.message?`<p>${esc(r.message)}</p>`:''}${r.confirmedSlot?`<p>Кездесу: ${fmt(r.confirmedSlot)}</p>`:''}
  ${r.status==='sent'?`<form data-f="accept"><input type="hidden" name="id" value="${r.id}"><label>Күнді таңдаңыз<select name="slot">${r.slots.map(s=>`<option value="${esc(s)}">${fmt(s)}</option>`).join('')}</select></label><div class="row"><button class="btn sm">Қабылдау</button><button type="button" class="btn danger sm" data-a="act" data-id="${r.id}" data-act="decline">Бас тарту</button></div></form>`:''}
  ${r.status==='confirmed'?`<button class="btn sm" data-a="act" data-id="${r.id}" data-act="complete">Кездесу өтті</button>`:''}
  ${r.status==='accepted'?'<p class="muted">Мектеп рұқсатын күтіп тұрмыз.</p>':''}</article>`).join('')}</div>`:'<div class="card tint"><p>Әзірге сұраныс жоқ.</p></div>')+
  `<h2 class="sp">Профиль</h2><form data-f="profile"><label>Мамандық<select name="profession">${PROF.map(p=>`<option value="${p}" ${p===e.profession?'selected':''}>${p}</option>`).join('')}</select></label>
  <label>Ұйым<input name="org" maxlength="100" value="${esc(e.org)}"></label><label>Өзіңіз туралы (500 таңбаға дейін)<textarea name="bio" maxlength="500">${esc(e.bio)}</textarea></label>
  <label>Тақырыптар (үтір арқылы)<input name="topics" value="${esc(e.topics.join(', '))}"></label>
  <label class="chk"><input type="checkbox" name="consent" ${e.consent?'checked':''}>Профильімнің (аты, мамандығы, ұйымы, сипаттамасы) каталогта жариялануына келісемін. Email жарияланбайды.</label><button class="btn">Сақтау</button></form>`;
},
async approve(t){
  let d;try{d=await api('/approval/'+t)}catch(e){app.innerHTML='<h1>Сілтеме жарамсыз</h1><p>Сілтемені мұғалімнен қайта сұраңыз.</p>';return}
  app.innerHTML=`<h1>Сыныпқа маман шақыруға рұқсат</h1><div class="card" style="max-width:560px"><p><strong>${esc(d.expertName)}</strong>, ${esc(d.expertProfession)}${d.expertOrg?', '+esc(d.expertOrg):''}</p>
  <p>${esc(d.school)}, ${esc(d.classLabel)} сынып (${esc(d.studentRange)} оқушы)</p><p>Тақырып: ${esc(d.topic)}</p><p>Уақыт: ${d.slot?fmt(d.slot):d.slots.map(fmt).join('; ')}</p></div>
  ${d.approval==='pending'?`<div class="row sp"><button class="btn" data-a="decide" data-t="${t}" data-d="approved">Рұқсат беремін</button><button class="btn danger" data-a="decide" data-t="${t}" data-d="rejected">Қабылдамаймын</button></div>`:`<p class="sp">${badge(AP[d.approval],d.approval==='approved'?'ok':'bad')}</p>`}`;
},
async admin(){
  if(!need('admin'))return;const d=await api('/admin');
  app.innerHTML=`<h1>Әкімші панелі</h1><div class="grid"><div class="card tint"><h3>${d.completed}</h3><p class="muted">Өткен кездесулер</p></div><div class="card"><h3>${d.experts.length}</h3><p class="muted">Мамандар</p></div><div class="card"><h3>${d.teachers}</h3><p class="muted">Мұғалімдер</p></div><div class="card"><h3>${d.requests.length}</h3><p class="muted">Сұраныстар</p></div></div>
  <h2 class="sp">Мамандар</h2><div class="wrap"><table class="tbl"><tr><th>Аты</th><th>Мамандық</th><th>Келісім</th><th>Статус</th><th></th></tr>${d.experts.map(e=>`<tr><td>${esc(e.name)}${e.demo?' '+badge('ТЕСТ','test'):''}<div class="muted">${esc(e.email||'')}</div></td><td>${esc(e.profession)}</td><td>${e.consent?'Бар':'Жоқ'}</td><td>${e.approved?badge('Расталған','ok'):badge('Күтуде','warn')}</td>
  <td class="row"><button class="btn sm ghost" data-a="appr" data-id="${e.id}" data-v="${!e.approved}">${e.approved?'Жасыру':'Растау'}</button><button class="btn sm danger" data-a="del" data-id="${e.id}">Жою</button></td></tr>`).join('')}</table></div>
  <h2 class="sp">Барлық сұраныстар</h2><div class="wrap"><table class="tbl"><tr><th>Тақырып</th><th>Мұғалім</th><th>Маман</th><th>Статус</th><th>Рұқсат</th></tr>${d.requests.map(r=>`<tr><td>${esc(r.topic)}</td><td>${esc(r.teacherName)}</td><td>${esc(r.expertName)}</td><td>${badge(...ST[r.status])}</td><td>${esc(AP[r.approval])}</td></tr>`).join('')}</table></div>`;
}};

const FORMS={
 async login(f){const d=await api('/login','POST',f);setUser(d);location.hash=home()},
 async register(f){const d=await api('/register','POST',f);setUser(d);toast('Тіркелу сәтті өтті');location.hash=home()},
 async request(f){await api('/requests','POST',f);toast('Сұраныс жіберілді');location.hash='#/teacher'},
 async profile(f){await api('/expert/me','PUT',{...f,consent:f.consent==='on'});toast('Профиль сақталды');route()},
 async accept(f){await api(`/requests/${f.id}/act`,'POST',{action:'accept',slot:f.slot});toast('Сұраныс қабылданды');route()},
 async feedback(f){await api(`/requests/${f.id}/act`,'POST',{action:'feedback',rating:f.rating,comment:f.comment});toast('Рахмет, пікіріңіз сақталды');route()}};
function setUser(d){token=d.token;me=d.user;localStorage.setItem('gc_token',token)}
document.addEventListener('submit',async e=>{const h=FORMS[e.target.dataset.f];if(!h)return;e.preventDefault();
  try{await h(Object.fromEntries(new FormData(e.target)))}catch(x){toast(x.message,true)}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const d=b.dataset;
  try{
   if(d.a==='lang'){localStorage.setItem('gc_lang',lang==='ru'?'kk':'ru');location.reload()}
   else if(d.a==='out'){token=null;me=null;localStorage.removeItem('gc_token');location.hash='#/';route()}
   else if(d.a==='copy'){await navigator.clipboard.writeText(d.v);toast('Сілтеме көшірілді')}
   else if(d.a==='act'){await api(`/requests/${d.id}/act`,'POST',{action:d.act});toast('Орындалды');route()}
   else if(d.a==='decide'){await api('/approval/'+d.t,'POST',{decision:d.d});toast('Шешім сақталды');route()}
   else if(d.a==='appr'){await api('/admin/expert/'+d.id,'POST',{approved:d.v==='true'});route()}
   else if(d.a==='del'&&confirm(tr('Профильді жою керек пе?'))){await api('/admin/expert/'+d.id,'DELETE');route()}
  }catch(x){toast(x.message,true)}});

async function route(){
  const h=location.hash||'#/',[,name,arg]=h.split('/');
  const map={'':'home',students:'students',catalog:'catalog',login:'login',register:'register',request:'request',teacher:'teacher',expert:'expert',approve:'approve',admin:'admin'};
  const v=V[map[name]||'home'];
  try{const out=await v(arg);if(typeof out==='string')app.innerHTML=out}catch(x){app.innerHTML=`<h1>Қате</h1><p>${esc(x.message)}</p>`;if(/Кіру керек/.test(x.message)){token=null;me=null}}
  nav();localize(document.body);window.scrollTo(0,0);app.focus({preventScroll:true});
}
window.addEventListener('hashchange',route);
(async()=>{if(token){try{me=(await api('/me')).user}catch{token=null;localStorage.removeItem('gc_token')}}route()})();
