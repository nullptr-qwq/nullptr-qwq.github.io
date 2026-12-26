import fs from 'node:fs';
import {associate} from './associate.mjs';
import path from 'node:path';
import {createHash,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
const source=path.resolve('../main/all solution set');
const {salt,key}=JSON.parse(fs.readFileSync('../oi-blog-tools/local-key.json','utf8'));
const secret=Buffer.from(key,'base64');
const paths=new Map(fs.readdirSync(source).filter(f=>/\.md$/i.test(f)).map(f=>[f,path.join(source,f)]));
for(const relative of ['26.12-27.2/2026.12-2.md','2026.12-3.md','不想写题解 2026.12.md']){
  const name=path.basename(relative), full=path.resolve('../main',relative);
  if(fs.existsSync(full))paths.set(name,full);
  else if(!paths.has(name))throw Error('找不到笔记 '+name);
}
const notes=[...paths.keys()].sort().reverse().map(file=>{
  const base=file.slice(0,-3), full=paths.get(file);
  const body=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(full));
  if(!body.trim()) throw Error('空文件 '+file);
  const date=base.match(/^(?:20)?(\d\d)\.(\d{1,2})\b/) || body.slice(0,160).match(/20(\d\d)\.(\d{1,2})\./);
  const modified=fs.statSync(full).mtime;
  const month=date?'20'+date[1]+'-'+date[2].padStart(2,'0'):modified.getFullYear()+'-'+String(modified.getMonth()+1).padStart(2,'0');
  const title=base.startsWith('不想写题解')?base:body.match(/^#{1,2}[ \t]+(.+)/)?.[1].trim() || base;
  return {id:'md-'+createHash('sha256').update(file).digest('hex').slice(0,24),
    title,month,body,type:base.includes('模拟赛')?'比赛复盘':'题解',
    tags:[base.startsWith('noi26')?'NOI 2026':base.includes('集训队')?'集训队':base.includes('模拟赛')?'模拟赛':'做题记录'],url:'',star:false};
});
if(!notes.length || notes.some(n=>!/^\d{4}-(0[1-9]|1[012])$/.test(n.month))) throw Error('请检查笔记目录和月份');
associate(notes,secret,salt,decrypt);
const plain=Buffer.from(JSON.stringify(notes));
function decrypt(box){
  const buf=Buffer.from(box.data,'base64');
  const dec=createDecipheriv('aes-256-gcm',secret,Buffer.from(box.iv,'base64'));
  dec.setAuthTag(buf.subarray(-16));
  return Buffer.concat([dec.update(buf.subarray(0,-16)),dec.final()]);
}
const old=JSON.parse(fs.readFileSync('notes.json','utf8'));
if(Array.isArray(old) && old.length) throw Error('请先备份原有笔记');
if(!Array.isArray(old) && decrypt(old).equals(plain)){
  console.log('笔记无变化'); process.exit(0);
}
const iv=randomBytes(12), enc=createCipheriv('aes-256-gcm',secret,iv);
const box={salt,iv:iv.toString('base64'),data:Buffer.concat([enc.update(plain),enc.final(),enc.getAuthTag()]).toString('base64')};
if(!decrypt(box).equals(plain)) throw Error('加密校验失败');
fs.writeFileSync('notes.json.tmp',JSON.stringify(box));
fs.renameSync('notes.json.tmp','notes.json');
console.log('已加密并校验 '+notes.length+' 篇笔记');
