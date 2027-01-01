// Where Baldur's Gate 3 is installed: the folder chosen in Settings, else Steam, else GOG
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// UTF-8 output, so folders with other letters than a-z survive
const ask=q=>{try{return execFileSync('cmd',['/d','/c','chcp 65001>nul & reg query '+q],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','ignore'],timeout:5000})}catch{return''}};
const values=s=>[...s.matchAll(/^\s+\S.*?\s+REG_SZ\s+(.+?)\s*$/gm)].map(m=>m[1]);
// The game folder itself, its Data folder or a folder beside Data (bin, Launcher) all lead to Data
exports.folder=(p,exists=fs.existsSync)=>{const q=typeof p==='string'?p.trim().replace(/^"(.*)"$/,'$1'):'';if(!path.isAbsolute(q))return;return[q,path.join(q,'Data'),path.join(q,'..','Data')].find(d=>exists(path.join(d,'Shared.pak')))};
exports.find=(chosen,{env=process.env,exists=fs.existsSync,read=f=>fs.readFileSync(f,'utf8'),query=ask}={})=>{
  const steam=root=>{const all=[root];for(const f of ['steamapps','config']){const v=path.join(root,f,'libraryfolders.vdf');if(exists(v))for(const m of read(v).matchAll(/"path"\s+"([^"]+)"/g))all.push(m[1].replace(/\\\\/g,'\\'))}
    for(const r of all){const d=exports.folder(path.join(r,'steamapps','common','Baldurs Gate 3'),exists);if(d)return d}};
  const first=(l,f)=>{for(const x of l){const d=f(x);if(d)return d}};
  // Windows is asked only when the usual places are empty, since that takes a moment
  return exports.folder(chosen,exists)||steam(path.join(env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Steam'))
    ||first(['HKCU\\Software\\Valve\\Steam /v SteamPath','HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam /v InstallPath'],q=>first(values(query(q)),steam))
    ||first(values(query('HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games /s /v path')),p=>exports.folder(p,exists))};
