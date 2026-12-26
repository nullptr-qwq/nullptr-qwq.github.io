import {createHub} from './hub.js?v=1';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
import {login,loadPrivate} from './auth.js?v=linked1';
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s#_-]/g,'');
const coll=new Intl.Collator('zh-CN',{numeric:true});
const opts=arr=>arr.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
let files,rows,byFile=false,page=1,results,sel=null;
const size=24;
const date=ms=>new Date(ms+8*3600000).toISOString().slice(0,16).replace('T',' ');
const monthLabel=m=>m.slice(0,4)+' 年 '+Number(m.slice(5))+' 月';
const newest=(a,b)=>b.modified-a.modified||coll.compare(a.name,b.name);
function months(){
 const months=new Set(files.filter(accepts).map(f=>f.month));
 $('month').innerHTML=opts([['','全部月份'],...[...months].sort().reverse().map(m=>[m,m])]);
}
function group(r,j){
 if(!byFile||!['time','empty'].includes($('sort').value)||(j&&results[(page-1)*size+j-1].month===r.month))return '';
 const total=results.filter(f=>f.month===r.month).length;
 return '<div class="month">'+monthLabel(r.month)+'<span>'+total+' 份</span></div>';
}
login('index.json', $('login'), $('lock')).then(async data=>{
  const [links,briefs]=await Promise.all([loadPrivate('links.json'),loadPrivate('briefs.json')]);
  files=data.files.map(([name,unit,total,,modified],id)=>({id,name,unit,total,modified,month:date(modified).slice(0,7),text:norm(name),train:name.startsWith('训练记录/'),items:[]}));
  rows=data.rows.map(([id,site,title,url,refs])=>{
   const {notes=[],code=[]}=links[id]||{};
   const row={id,site,title,url,notes,code,brief:briefs[id],refs:refs.slice().sort(([a],[b])=>newest(files[a],files[b])),text:norm([id,site,title,url,briefs[id]?.[0]||"",...code,...notes.map(n=>n.label)].join(' '))};
   for(const [j,loc,kind] of refs)files[j].items.push({row,loc,kind});
   return row;
  });

  $('app').hidden=$('lock').hidden=false;
  $('site').innerHTML=opts([['','全部平台'],...Array.from(new Set(rows.map(r=>r.site))).sort().map(s=>[s,s])]);
  months();switchView(true);
  const hub=createHub({rows,files,esc,reader,loadPrivate,notes:()=>notesPromise??=loadPrivate('../notes.json'),codes:()=>sourcePromise??=loadPrivate('sources.json')});
  function fromHash(){
   const id=location.hash.slice(1);
   const r=rows.find(x=>x.id.toLowerCase()===id.toLowerCase());
   const special=hub.route(id);
   $('app').hidden=!!r||special;
   $('detail').hidden=!r;
   document.querySelector('.hero').hidden=!!r||special;
   document.title=r?r.id+' · '+(r.title||'选讲题库'):'选讲题库 · OI Index';
   $('detail').replaceChildren();
   if(special){document.title=(id.startsWith('trick')?'Tricks 知识库':'全站搜索')+' · OI';return}
   if(id==='missing'||id==='brief'){
    $('scope').value='2';months();$('month').value=$('site').value=$('q').value='';
    $('match').value=id;switchView(false);window.scrollTo(0,0);
   }
   if(!r)return;
   $('detail').innerHTML='<a class="back" href="#">← 返回题库</a><h1>'+tag(r.site)+' '+esc(r.id)+' '+esc(r.title)+'</h1>'+content({...r,items:r.refs},true);
   window.scrollTo(0,0);
  }
  window.onhashchange=fromHash;fromHash();
}).catch(()=>{$('summary').textContent='关联索引加载失败，请刷新重试。'});
function switchView(mode,selected=null){
 if(sel!==null&&selected===null)$('q').value='';
 byFile=mode;sel=selected;$('mine').hidden=mode;
 $('byFile').classList.toggle('on',mode);$('byId').classList.toggle('on',!mode);
 $('sort').innerHTML=opts(mode?[['time','最近修改'],['name','按文件名'],['freq','收录最多'],['empty','待核对']]:[['freq','出处最多'],['name','按题号'],['multi','多份资料收录']]);
 if(selected!==null){$('q').value=files[selected].name;$('site').value=''}
 filter();if(selected!==null){$('list').querySelector('details').open=true;topList()}
}
function accepts(f){return $('scope').value==='2'||f.train===($('scope').value==='1')}
function filter(){
 page=1;
 const q=norm($('q').value),site=$('site').value,sort=$('sort').value;
 const scope=files.filter(f=>accepts(f)&&(!$('month').value||f.month===$('month').value)),allowed=new Set(scope.map(f=>f.id));
 const available=rows.filter(r=>r.refs.some(([j])=>allowed.has(j)));
 $('summary').textContent=available.length.toLocaleString()+' 道题目　/　'+scope.length+' 份资料　/　'+new Set(available.map(r=>r.site)).size+' 个平台';
 if(byFile){
  results=scope.filter(f=>sel===null||f.id===sel).map(f=>({...f,items:f.items.filter(({row:r})=>(!site||site===r.site)&&(f.text.includes(q)||r.text.includes(q)))}))
   .filter(f=>sort==='empty'?f.items.length===0&&!files[f.id].items.length&&f.text.includes(q):f.items.length||(!site&&f.text.includes(q)));
 }else{
  const match=$('match').value;
  results=available.filter(r=>!site||r.site===site).map(r=>({...r,items:r.refs.filter(([j])=>allowed.has(j)&&(r.text.includes(q)||files[j].text.includes(q)))}))
   .filter(r=>r.items.length>=(sort==='multi'?2:1));
  const count=fn=>results.filter(fn).length;
  $('stats').textContent='有题意 '+count(r=>r.brief)+'　待补 '+count(r=>!r.brief)+'　有代码 '+count(r=>r.code.length)+'　有题解 '+count(r=>r.notes.length)+'　两者都有 '+count(r=>r.notes.length&&r.code.length);
  results=results.filter(r=>{
    const c=r.code.length,n=r.notes.length;
    return !match||({brief:!!r.brief,missing:!r.brief,both:c&&n,code:c,notes:n,codeOnly:c&&!n,notesOnly:n&&!c,multi:r.items.filter(([j])=>!files[j].train).length>1,star:r.notes.some(x=>x.label.includes('*'))})[match];
  });
 }
 results.sort(byFile&&['time','empty'].includes(sort)?newest:(a,b)=>((sort==='freq'||sort==='multi')&&b.items.length-a.items.length)||coll.compare(a.name||a.id,b.name||b.id));
 paint();
}
const tag=s=>'<span class="tag" data-s="'+esc(s)+'">'+esc(s)+'</span>';
const badges=r=>(r.code.length?'<b class="badge">代码</b>':'')+(r.notes.length?'<b class="badge noteBadge">题解</b>':'');
const title=r=>'<span class="code">'+esc(r.id)+'</span>'+esc(r.title)+badges(r);
const link=(r,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+text+' ↗</a>';
const pos=(j,l,k)=>'<span>'+(!l?'':l==='0'?'文件名':files[j].unit+' '+esc(l))+'</span><em>'+esc(k)+'</em>';
function expand(r){
 if(!r.items.length)return '<p>尚未识别出可定位的公开题目，请对照原件核对。</p>';
 if(byFile)return r.items.slice().sort((a,b)=>(parseInt(a.loc)||Infinity)-(parseInt(b.loc)||Infinity)).map(x=>'<div class="ref">'+'<button data-jump="'+esc(x.row.id)+'">'+title(x.row)+'</button>'+pos(r.id,x.loc,x.kind)+'</div>').join('');
 return content(r,false);
}
let notesPromise;
const reader=()=>import('./reader.js?v=2');
function content(r,full){
 const solutions=r.notes.map((n,i)=>'<details class="solution" data-note="'+esc(n.id)+'" data-heading="'+n.i+'" '+(full&&i===0?'open':'')+'><summary><span>我的题解 · '+esc(n.title)+'</span><strong>'+esc(n.label)+'</strong></summary><div class="prose">正在读取题解…</div></details>').join('');
 const actions='<div class="open">'+r.code.map(name=>'<button class="showcode" data-code="'+esc(name)+'">查看代码 · '+esc(name)+'</button>').join('')+(full?'':'<a href="#'+esc(r.id)+'">题目详情</a>')+link(r,'打开原题')+'</div>';
 const intro=r.brief?'<details class="brief" data-problem="'+esc(r.id)+'" '+(full?'open':'')+'><summary>简要题意 <small>'+esc(r.brief[1])+'</small></summary><div class="prose"></div></details>':'<p class="pending">暂缺可靠题意 · 可查看原题</p>';
 return solutions+intro+actions+'<div class="refsLabel">资料出处</div>'+r.items.map(([j,l,k])=>'<div class="ref"><button data-file="'+j+'">'+esc(files[j].name)+'<time>'+date(files[j].modified)+'</time></button>'+pos(j,l,k)+'</div>').join('');
}
document.addEventListener('toggle',async e=>{
 const d=e.target;
 if(d.matches?.('details.brief')&&d.open&&!d.dataset.loaded){
  const [text,source,ref,pg]=rows.find(x=>x.id===d.dataset.problem).brief;
  const box=d.querySelector('.prose');
  try{
   const {markdown}=await reader();
   box.innerHTML=markdown(text);
   const cite=document.createElement('p');cite.className='origin';
   cite.textContent=typeof ref==='number'?files[ref].name+' · '+files[ref].unit+' '+pg+' · 自动提取，请核对原题':source==='做题记录摘录'?ref:ref?'自动摘编自 '+(/^UOJ/.test(ref)?'':'洛谷 ')+ref+' · 以原题为准':'';
   if(cite.textContent)box.append(cite);
   d.dataset.loaded='1';
  }catch{box.textContent=text}
  return;
 }
 if(!d.matches?.('details.solution')||!d.open||d.dataset.loaded)return;
 const body=d.querySelector('.prose');
 try{
  const [notes,{markdown,sectionText}]=await Promise.all([notesPromise??=loadPrivate('../notes.json'),reader()]);
  const note=notes.find(n=>n.id===d.dataset.note);
  const section=sectionText(note.body,Number(d.dataset.heading));
  body.innerHTML=section?markdown(section):'<p>原笔记此处只有标题。</p>';
  d.dataset.loaded='1';
 }catch{
  notesPromise=null;body.textContent='读取失败，收起后重新展开可重试。';
 }
},true);
function topList(){$('app').scrollIntoView({block:'start'})}
function paint(){
 const start=(page-1)*size,total=Math.ceil(results.length/size);
 $('count').textContent='找到 '+results.length.toLocaleString()+(byFile?' 份资料':' 道题目')+(results.length?' · 第 '+page+' / '+total+' 页':'');
 $('list').innerHTML=results.length?'<div class="head"><span>'+(byFile?'格式':'平台')+'</span><span>'+(byFile?'课件路径':'题号与题名')+'</span><span class="num">'+(byFile?'收录':'出处')+'</span></div>'+results.slice(start,start+size).map((r,j)=>
  group(r,j)+'<details><summary>'+tag(byFile?r.name.split('.').pop().toUpperCase():r.site)+'<span class="title">'+(byFile?esc(r.name)+'<time>修改于 '+date(r.modified)+'</time>':title(r))+'</span><span class="num">'+(r.items.length?r.items.length+(byFile?' 题':' 份'):'待核对')+'</span><span class="arrow">›</span></summary><div class="inner"></div></details>').join(''):'<p class="empty">没有匹配结果，试试其他关键词或扩大资料范围。</p>';
 $('list').querySelectorAll('details').forEach((d,i)=>d.ontoggle=()=>{if(d.open&&!d.lastElementChild.childElementCount)d.lastElementChild.innerHTML=expand(results[start+i])});
 const btn=(n,label)=>'<button data-page="'+n+'" '+(n===page?'class="on" aria-current="page"':'')+'>'+label+'</button>';
 let numbers=[...new Set([1,page-1,page,page+1,total])].filter(n=>n>0&&n<=total).sort((a,b)=>a-b);
 $('pages').innerHTML=total<2?'':(page>1?btn(page-1,'‹'):'')+numbers.map((n,i)=>(i&&n-numbers[i-1]>1?'…':'')+btn(n,n)).join('')+(page<total?btn(page+1,'›'):'');
}
$('pages').onclick=e=>{if(e.target.dataset.page){page=+e.target.dataset.page;paint();topList()}};
let sourcePromise,originalSource;
$('hub').onclick=$('detail').onclick=$('list').onclick=async e=>{
 const d=e.target.closest('button')?.dataset;
 if(!d)return;
 if('copy' in d){
  const btn=e.target.closest('button');
  try{await navigator.clipboard.writeText(btn.nextElementSibling.textContent);btn.textContent='已复制'}catch{btn.textContent='请手动复制'}
 }
 if(d.file!==undefined){
  if(!$('detail').hidden||!$('hub').hidden){
   history.replaceState(null,'',location.pathname);window.onhashchange();
   $('scope').value='2';months();$('month').value='';
  }
  switchView(true,+d.file);
 }
 if(d.jump)location.hash=d.jump;
 if(d.code){
  $('filename').textContent=d.code;
  $('source').textContent='正在解密代码…';$('copy').disabled=true;$('copy').textContent='复制';
  $('viewer').showModal();
  try{
   const [codes,{highlightCpp}]=await Promise.all([sourcePromise??=loadPrivate('sources.json'),reader()]);
   if(!codes[d.code])throw Error();
   if($('filename').textContent===d.code){originalSource=codes[d.code];$('source').innerHTML=highlightCpp(originalSource).replace(/\r/g,'&#13;');$('viewer').querySelector('pre').scrollTop=0;$('copy').disabled=false}
  }catch{sourcePromise=null;$('source').textContent='代码加载失败，请关闭后重试。'}
 }
};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(originalSource);$('copy').textContent='已复制'}catch{$('copy').textContent='请手动复制'}};
$('close').onclick=()=>$('viewer').close();
$('match').onchange=filter;
$('byId').onclick=()=>switchView(false);
$('byFile').onclick=()=>switchView(true);
$('q').oninput=()=>{sel=null;filter()};
$('scope').onchange=()=>{months();$('month').onchange()};
$('month').onchange=()=>{if(sel!==null)$('q').value='';sel=null;filter()};
$('site').onchange=()=>{if($('sort').value==='empty')$('sort').value='name';filter()};
$('sort').onchange=()=>{if($('sort').value==='empty')$('site').value='';filter()};
$('reset').onclick=()=>{$('match').value='';$('month').value='';$('site').value=$('q').value='';switchView(byFile)};
document.onkeydown=e=>{if(e.key==='/'&&rows&&!$('viewer').open&&!e.target.matches('input,textarea,select')){e.preventDefault();if($('hub').hidden)location.hash='search';else $('globalQ')?.focus()}};
