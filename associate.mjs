import fs from 'node:fs';
import {marked} from '../oi-blog-tools/node_modules/marked/lib/marked.esm.js';
import {createCipheriv,randomBytes} from 'node:crypto';

export function associate(notes,secret,salt,decrypt){
 const load=file=>JSON.parse(decrypt(JSON.parse(fs.readFileSync(file))));
 const {rows,files}=load('problems/index.json');
 const ids=new Map(rows.map(([id])=>[id.toUpperCase(),id]));
 const urls=new Map(rows.map(([id,,,url])=>[url.toLowerCase().replace(/^https?:\/\//,''),id]));
 const links={},sources={};
 const entry=id=>links[id]??={notes:[],code:[]};
 const roots=['../Practice/','../../Code/Practice/'];
 const codeFiles=roots.flatMap(root=>fs.readdirSync(root,{withFileTypes:true})
   .filter(f=>f.isFile()&&/\.cpp$/i.test(f.name)).map(f=>({root,name:f.name})));
 if(!codeFiles.length)throw Error('Practice 目录为空');
 for(const {root,name} of codeFiles){
  const id=ids.get(name.slice(0,-4).toUpperCase());
  if(!id)continue;
  const raw=fs.readFileSync(root+name);
  let text;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(raw)}
  catch{text=new TextDecoder('gb18030',{fatal:true}).decode(raw)}
  if(!text.trim()||text.includes('\0'))continue;
  if(/-----BEGIN .*PRIVATE KEY|gh[pousr]_[a-zA-Z0-9]{25}|(?:password|api[_-]?key|access_token)\s*[:=]\s*["'][^"']{5}/i.test(text))throw Error('请检查敏感信息 '+name);
  const versions=entry(id).code;
  if(versions.some(file=>sources[file]===text))continue;
  const label=root===roots[0]?name:'Code/Practice/'+name;
  sources[label]=text;versions.push(label);
 }
 for(const note of notes){
  note.related={};
  const headers=marked.lexer(note.body).filter(t=>t.type==='heading');
  headers.forEach(({text},i)=>{
   const found=new Set();
   const add=s=>{const id=ids.get(s.toUpperCase());if(id)found.add(id)};
   const clean=text.replace(/https?:\/\/[^\s)]+/gi,url=>{
    const u=url.toLowerCase().split(/[?#]/)[0].replace(/^https?:\/\//,'').replace(/\/$/,'');
    if(urls.has(u))add(urls.get(u));
    let m=u.match(/^(qoj|uoj|loj|pjudge)\.ac\/(?:contest\/\d+\/)?(?:problem|p)\/(\d+)$/);
    if(m)add(m[1]+m[2]);
    m=u.match(/^codeforces\.com\/(?:contest|gym)\/(\d+)\/problem\/([a-z]\d?)$/);
    if(m)add('CF'+m[1]+m[2]);
    m=u.match(/^(?:www\.)?luogu\.(?:com\.cn|com|me)\/problem\/([\w-]+)/);
    if(m)add(m[1]);
    return '';
   });
   for(const m of clean.matchAll(/(?<![a-z0-9])(?:CF|QOJ|UOJ|LOJ|PJudge|HDU|BZOJ|POJ|P|A[BRG]C)[ #_-]*\d+(?:[_-]?[a-z]\d?)?(?![a-z0-9])/gi))add(m[0].replace(/[ #_-]/g,''));
   if(!found.size)return;
   note.related[i]=[...found];
   const label=clean.replace(/[\[\]()]/g,'').trim().slice(0,100);
   for(const id of found)entry(id).notes.push({id:note.id,title:note.title,label,i});
  });
 }
 function save(file,data){
  if(fs.existsSync(file)&&JSON.stringify(load(file))===JSON.stringify(data))return;
  const iv=randomBytes(12),enc=createCipheriv('aes-256-gcm',secret,iv);
  const plain=Buffer.from(JSON.stringify(data));
  const box={salt,iv:iv.toString('base64'),data:Buffer.concat([enc.update(plain),enc.final(),enc.getAuthTag()]).toString('base64')};
  if(!decrypt(box).equals(plain))throw Error('校验失败');
  fs.writeFileSync(file+'.tmp',JSON.stringify(box));fs.renameSync(file+'.tmp',file);
 }
 save('problems/links.json',links);
 save('problems/sources.json',sources);
 for(const all of [false,true]){
  const list=rows.filter(r=>all||r[4].some(([j])=>!files[j][0].startsWith('训练记录/'))).map(([id])=>links[id]).filter(Boolean);
  console.log(all?'全部':'课件',list.length,list.filter(x=>x.code.length).length,list.filter(x=>x.notes.length).length,list.filter(x=>x.notes.length&&x.code.length).length);
 }
}
