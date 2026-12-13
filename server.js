'use strict';
// Guest Class: тәуелділіксіз Node.js сервері (API + статикалық файлдар)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000;
const APPROVAL=process.env.APPROVAL_MODE==='optional'?'not_required':'pending'; // мектеп рұқсаты: required (әдепкі) | optional
const DBF=path.join(__dirname,'data','db.json');
fs.mkdirSync(path.dirname(DBF),{recursive:true});
let db=fs.existsSync(DBF)?JSON.parse(fs.readFileSync(DBF,'utf8')):{users:[],experts:[],requests:[]};
const save=()=>fs.writeFileSync(DBF,JSON.stringify(db,null,1));
const rid=()=>crypto.randomBytes(8).toString('hex');
const hp=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const sessions=new Map();
const str=(v,n=200)=>String(v??'').trim().slice(0,n);
function mkUser(role,name,email,password,extra={}){const salt=rid();const u={id:rid(),role,name,email:email.toLowerCase(),salt,hash:hp(password,salt),...extra};db.users.push(u);return u}
if(!db.users.some(u=>u.role==='admin')){
  const gen=!process.env.ADMIN_PASSWORD, pw=process.env.ADMIN_PASSWORD||rid(), em=process.env.ADMIN_EMAIL||'admin@guestclass.local';
  mkUser('admin','Әкімші',em,pw);save();
  console.log('Әкімші аккаунты жасалды:',em,gen?('құпия сөз: '+pw):'(құпия сөз ADMIN_PASSWORD ішінде)');
}
if(process.env.DEMO_ACCOUNTS==='1'&&!db.users.some(u=>u.email==='teacher@test.guestclass')){ // тест-аккаунттар: қайта қосылғанда қайта жасалады
  mkUser('teacher','ТЕСТ: Мұғалім','teacher@test.guestclass','test-teacher-1',{school:'Тест мектебі'});
  const te=mkUser('expert','ТЕСТ: Маман','expert@test.guestclass','test-expert-1');
  db.experts.push({id:te.id,name:te.name,profession:'IT маманы',org:'Тест ұйымы',bio:'Сценарийді тексеруге арналған тест профилі. Нақты адам емес.',topics:['Тест тақырып'],consent:true,approved:true,test:true});save();
}
const J=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
const bad=(res,m,c=400)=>J(res,c,{error:m});
const body=req=>new Promise(ok=>{let b='';req.on('data',d=>{b+=d;if(b.length>1e5)req.destroy()});req.on('end',()=>{try{ok(b?JSON.parse(b):{})}catch{ok({})}})});
const who=req=>{const id=sessions.get(req.headers['x-token']);return db.users.find(u=>u.id===id)};
const pubEx=e=>({id:e.id,name:e.name,profession:e.profession,org:e.org,bio:e.bio,topics:e.topics,demo:!!e.demo,test:!!e.test});
const log=(r,s,by)=>{r.status=s;r.history.push({at:new Date().toISOString(),status:s,by})};
const rv=(r,u)=>{const t=db.users.find(x=>x.id===r.teacherId),e=db.experts.find(x=>x.id===r.expertId);
  return {...r,approvalToken:u.role==='expert'?undefined:r.approvalToken,teacherName:t&&t.name,expertName:e&&e.name,expertProfession:e&&e.profession}};
const login=(res,u)=>{const t=rid()+rid();sessions.set(t,u.id);J(res,200,{token:t,user:{id:u.id,role:u.role,name:u.name,school:u.school}})};
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};

async function api(req,res,p){
  const m=req.method,u=who(req);let x;
  if(m==='POST'&&p==='/api/register'){
    const b=await body(req),role=b.role,email=str(b.email,120).toLowerCase(),name=str(b.name,80);
    if(!['teacher','expert'].includes(role))return bad(res,'Рөлді таңдаңыз');
    if(!name||!/^\S+@\S+\.\S+$/.test(email))return bad(res,'Аты-жөні мен email дұрыс емес');
    if(str(b.password,100).length<8)return bad(res,'Құпия сөз кемінде 8 таңба болуы керек');
    if(db.users.some(x=>x.email===email))return bad(res,'Бұл email тіркелген',409);
    const nu=mkUser(role,name,email,b.password,role==='teacher'?{school:str(b.school,120)}:{});
    if(role==='expert')db.experts.push({id:nu.id,name,profession:'',org:'',bio:'',topics:[],consent:false,approved:false});
    save();return login(res,nu);
  }
  if(m==='POST'&&p==='/api/login'){
    const b=await body(req),nu=db.users.find(x=>x.email===str(b.email,120).toLowerCase());
    if(!nu||!crypto.timingSafeEqual(Buffer.from(hp(str(b.password,100),nu.salt)),Buffer.from(nu.hash)))return bad(res,'Email немесе құпия сөз қате',401);
    return login(res,nu);
  }
  if(m==='GET'&&p==='/api/me')return u?J(res,200,{user:{id:u.id,role:u.role,name:u.name,school:u.school}}):bad(res,'Кіру керек',401);
  if(m==='GET'&&p==='/api/experts')return J(res,200,db.experts.filter(e=>e.approved&&e.consent).map(pubEx));
  if(m==='GET'&&p==='/api/expert/me'){if(!u||u.role!=='expert')return bad(res,'Рұқсат жоқ',403);return J(res,200,db.experts.find(e=>e.id===u.id))}
  if(m==='PUT'&&p==='/api/expert/me'){
    if(!u||u.role!=='expert')return bad(res,'Рұқсат жоқ',403);
    const b=await body(req),e=db.experts.find(e=>e.id===u.id);
    Object.assign(e,{profession:str(b.profession,60),org:str(b.org,100),bio:str(b.bio,500),
      topics:str(b.topics,200).split(',').map(s=>s.trim()).filter(Boolean).slice(0,6),consent:b.consent===true||b.consent==='on'});
    save();return J(res,200,e);
  }
  if(m==='POST'&&p==='/api/requests'){
    if(!u||u.role!=='teacher')return bad(res,'Тек мұғалім сұраныс жібере алады',403);
    const b=await body(req),e=db.experts.find(e=>e.id===b.expertId&&e.approved&&e.consent&&!e.demo);
    if(!e)return bad(res,'Маман табылмады немесе әлі расталмаған');
    const slots=[b.slot1,b.slot2,b.slot3].map(s=>str(s,40)).filter(Boolean);
    if(!slots.length||!str(b.topic)||!str(b.classLabel,30)||!str(b.school||u.school,120))return bad(res,'Мектеп, сынып, тақырып және кемінде бір уақытты толтырыңыз');
    const r={id:rid(),teacherId:u.id,expertId:e.id,school:str(b.school||u.school,120),classLabel:str(b.classLabel,30),studentRange:str(b.studentRange,20),
      topic:str(b.topic,150),message:str(b.message,500),slots,status:'sent',approval:APPROVAL,approvalToken:rid()+rid(),confirmedSlot:null,feedback:null,
      created:new Date().toISOString(),history:[{at:new Date().toISOString(),status:'sent',by:'teacher'}]};
    db.requests.push(r);save();return J(res,201,rv(r,u));
  }
  if(m==='GET'&&p==='/api/requests'){
    if(!u)return bad(res,'Кіру керек',401);
    const list=db.requests.filter(r=>u.role==='admin'||r.teacherId===u.id||r.expertId===u.id);
    return J(res,200,list.map(r=>rv(r,u)).reverse());
  }
  if(m==='POST'&&(x=p.match(/^\/api\/requests\/(\w+)\/act$/))){
    if(!u)return bad(res,'Кіру керек',401);
    const r=db.requests.find(r=>r.id===x[1]),b=await body(req);
    if(!r)return bad(res,'Сұраныс табылмады',404);
    if(r.expertId===u.id){
      if(b.action==='accept'&&r.status==='sent'){
        if(!r.slots.includes(b.slot))return bad(res,'Уақытты таңдаңыз');
        r.confirmedSlot=b.slot;log(r,'accepted','expert');
        if(r.approval!=='pending'&&r.approval!=='rejected')log(r,'confirmed','system');
      }else if(b.action==='decline'&&r.status==='sent')log(r,'declined','expert');
      else if(b.action==='complete'&&r.status==='confirmed')log(r,'completed','expert');
      else return bad(res,'Бұл әрекет қазіргі статусқа сәйкес емес');
    }else if(r.teacherId===u.id){
      if(b.action==='cancel'&&['sent','accepted','confirmed'].includes(r.status))log(r,'cancelled','teacher');
      else if(b.action==='feedback'&&r.status==='completed'&&!r.feedback){
        const n=Number(b.rating);if(!(n>=1&&n<=5))return bad(res,'Бағаны таңдаңыз');
        r.feedback={rating:n,comment:str(b.comment,300)};
      }else return bad(res,'Бұл әрекет қазіргі статусқа сәйкес емес');
    }else return bad(res,'Рұқсат жоқ',403);
    save();return J(res,200,rv(r,u));
  }
  if((x=p.match(/^\/api\/approval\/(\w+)$/))){
    const r=db.requests.find(r=>r.approvalToken===x[1]);
    if(!r)return bad(res,'Сілтеме жарамсыз',404);
    const e=db.experts.find(e=>e.id===r.expertId);
    if(m==='GET')return J(res,200,{school:r.school,classLabel:r.classLabel,studentRange:r.studentRange,topic:r.topic,slot:r.confirmedSlot,slots:r.slots,
      expertName:e&&e.name,expertProfession:e&&e.profession,expertOrg:e&&e.org,approval:r.approval,status:r.status});
    if(m==='POST'){
      const b=await body(req);
      if(r.approval!=='pending')return bad(res,'Шешім бұрын қабылданған');
      if(b.decision==='approved'){r.approval='approved';if(r.status==='accepted')log(r,'confirmed','school')}
      else if(b.decision==='rejected'){r.approval='rejected';if(!['completed','declined','cancelled'].includes(r.status))log(r,'cancelled','school')}
      else return bad(res,'Шешімді таңдаңыз');
      save();return J(res,200,{approval:r.approval});
    }
  }
  if(p.startsWith('/api/admin')){
    if(!u||u.role!=='admin')return bad(res,'Рұқсат жоқ',403);
    if(m==='GET'&&p==='/api/admin')return J(res,200,{teachers:db.users.filter(x=>x.role==='teacher').length,
      experts:db.experts.map(e=>({...e,email:(db.users.find(x=>x.id===e.id)||{}).email})),requests:db.requests.map(r=>rv(r,u)).reverse(),
      completed:db.requests.filter(r=>r.status==='completed').length});
    if((x=p.match(/^\/api\/admin\/expert\/(\w+)$/))){
      const e=db.experts.find(e=>e.id===x[1]);if(!e)return bad(res,'Табылмады',404);
      if(m==='POST'){const b=await body(req);e.approved=b.approved===true;save();return J(res,200,e)}
      if(m==='DELETE'){db.experts=db.experts.filter(y=>y!==e);save();return J(res,200,{ok:true})}
    }
  }
  bad(res,'Табылмады',404);
}
http.createServer(async(req,res)=>{
  try{
    const p=new URL(req.url,'http://x').pathname;
    if(p.startsWith('/api/'))return await api(req,res,p);
    let f=path.normalize(path.join(__dirname,'public',p==='/'?'index.html':p));
    if(!f.startsWith(path.join(__dirname,'public'))||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(__dirname,'public','index.html');
    res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    fs.createReadStream(f).pipe(res);
  }catch(err){console.error(err);if(!res.headersSent)bad(res,'Сервер қатесі',500)}
}).listen(PORT,()=>console.log('Guest Class: http://localhost:'+PORT));
