// Finding the game: made-up folders and registry answers, so no game is needed
const test=require('node:test'),assert=require('assert'),path=require('path'),G=require('../src/game.js');
const world=(paks,files={},reg={})=>({env:{'ProgramFiles(x86)':'C:\\PF'},exists:f=>paks.some(p=>path.join(p,'Shared.pak')===f)||f in files,read:f=>files[f],query:q=>Object.entries(reg).filter(([k])=>q.startsWith(k)).map(([,v])=>v).join('')});
const game='\\steamapps\\common\\Baldurs Gate 3\\Data',vdf=p=>'"libraryfolders"\n{\n"0"\n{\n"path"\t\t"'+p.replace(/\\/g,'\\\\')+'"\n}\n}',row=(n,p)=>'\r\nHKEY\\x\r\n    '+n+'    REG_SZ    '+p+'\r\n\r\n';
test('Steam in its usual place, and a library on another disk',()=>{assert.equal(G.find('',world(['C:\\PF\\Steam'+game])),'C:\\PF\\Steam'+game);
  for(const f of ['steamapps','config'])assert.equal(G.find('',world(['E:\\Spel'+game],{['C:\\PF\\Steam\\'+f+'\\libraryfolders.vdf']:vdf('E:\\Spel')})),'E:\\Spel'+game)});
test('Steam somewhere else, with the library it lists, and GOG',()=>{const s=row('SteamPath','d:/program/steam');assert.equal(G.find('',world(['d:\\program\\steam'+game],{},{'HKCU\\Software\\Valve':s})),'d:\\program\\steam'+game);
  assert.equal(G.find('',world(['F:\\Ö'+game],{'d:\\program\\steam\\steamapps\\libraryfolders.vdf':vdf('F:\\Ö')},{'HKCU\\Software\\Valve':s})),'F:\\Ö'+game);
  assert.equal(G.find('',world(['G:\\GOG Games\\Baldurs Gate 3\\Data'],{},{'HKLM\\SOFTWARE\\WOW6432Node\\GOG.com':row('path','G:\\GOG Games\\Other')+row('path','G:\\GOG Games\\Baldurs Gate 3')})),'G:\\GOG Games\\Baldurs Gate 3\\Data')});
test('the chosen folder comes first, and one that is gone is passed over',()=>{const w=world(['C:\\PF\\Steam'+game,'H:\\BG3\\Data']);for(const p of ['H:\\BG3','H:\\BG3\\','H:\\BG3\\Data','H:\\BG3\\bin',' "H:\\BG3" '])assert.equal(G.find(p,w),'H:\\BG3\\Data',p);for(const p of ['H:\\Borta','BG3','',null,5])assert.equal(G.find(p,w),'C:\\PF\\Steam'+game)});
test('nothing found is an answer too',()=>assert.equal(G.find('',world([])),undefined));
