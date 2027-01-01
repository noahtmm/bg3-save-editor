// The user's own item sets and looks: one small JSON file, checked both when read and when written
const fs=require('fs');
const text=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n,str=v=>text(v,120);
const check=p=>{const bad=()=>{throw Error('The file with your item sets and looks is damaged')},list=x=>Array.isArray(x)&&x.length<=200;if(!p||!list(p.items)||!list(p.looks))bad();
  return{items:p.items.map(s=>{if(!s||!text(s.name,40)||!list(s.list)||!s.list.length)bad();return{name:s.name,list:s.list.map(i=>{if(!i||!str(i.id)||!str(i.name)||!Number.isInteger(i.n)||i.n<1||i.n>9999)bad();return{id:i.id,name:i.name,n:i.n}})}}),
    looks:p.looks.map(s=>{if(!s||!text(s.name,40)||!s.look||typeof s.look!=='object')bad();const l=Object.entries(s.look);if(!l.length||l.length>60||l.some(([k,v])=>!str(k)||!v||!str(v.id)||!str(v.name)))bad();return{name:s.name,from:str(s.from)?s.from:'',look:Object.fromEntries(l.map(([k,v])=>[k,{id:v.id,name:v.name}]))}})}};
exports.read=f=>fs.existsSync(f)?check(JSON.parse(fs.readFileSync(f,'utf8'))):{items:[],looks:[]};
exports.write=(f,p)=>{const v=check(p);fs.writeFileSync(f+'.new',JSON.stringify(v,null,1));fs.renameSync(f+'.new',f);return v};

// What the app remembers between starts. None of it is important, so anything odd simply falls back to nothing
const clean=p=>{const ids=(x,n)=>Array.isArray(x)?[...new Set(x.filter(str))].slice(0,n):[],l=p&&p.last,s=v=>typeof v==='string'&&v.length<200?v:'';return{lang:p&&/^[a-z]{2}(-[A-Z][a-z]{3})?$/.test(p.lang)?p.lang:'',reopen:!!(p&&p.reopen),game:p&&typeof p.game==='string'&&p.game.length<500?p.game:'',fav:ids(p&&p.fav,300),recent:ids(p&&p.recent,24),last:l&&s(l.folder)?{folder:l.folder,char:s(l.char),tab:s(l.tab),sec:s(l.sec)}:null}};
exports.prefs=f=>{try{return clean(JSON.parse(fs.readFileSync(f,'utf8')))}catch{return clean(null)}};
exports.savePrefs=(f,p)=>{const v=clean(p);fs.writeFileSync(f+'.new',JSON.stringify(v));fs.renameSync(f+'.new',f);return v};
