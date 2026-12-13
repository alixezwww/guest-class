// Тек көрсету үшін: ТЕСТ деп белгіленген үлгі профильдер. Нақты адамдар емес.
const fs=require('fs'),path=require('path'),f=path.join(__dirname,'..','data','db.json');
fs.mkdirSync(path.dirname(f),{recursive:true});
const db=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{users:[],experts:[],requests:[]};
db.experts=db.experts.filter(e=>!e.demo);
['IT маманы','Инженер','Дәрігер'].forEach((p,i)=>db.experts.push({id:'demo'+i,demo:true,name:'Үлгі профиль: '+p,profession:p,org:'Мысал ұйым',
  bio:'Бұл тек интерфейсті көрсету үшін жасалған үлгі. Нақты адам емес.',topics:['Мысал тақырып'],consent:true,approved:true}));
fs.writeFileSync(f,JSON.stringify(db,null,1));console.log('Үлгі профильдер қосылды (ТЕСТ).');
