const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s#_-]/g,'');
const coll=new Intl.Collator('zh-CN',{numeric:true});
const opts=arr=>arr.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
let files,rows,byFile=false,page=1,results,sel=null,box;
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
$('gate').onsubmit=async e=>{
 e.preventDefault();
 const b=e.target.querySelector('button'); b.disabled=true;
 $('status').textContent='正在解锁…';
 try{
  if(!box){const r=await fetch('index.json?v=rail2',{cache:'no-store'});if(!r.ok)throw Error();box=await r.json()}
  const pass=await crypto.subtle.importKey('raw',new TextEncoder().encode($('pw').value),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(box.salt),iterations:600000,hash:'SHA-256'},pass,{name:'AES-GCM',length:256},false,['decrypt']);
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(box.iv)},key,bytes(box.data));
  const data=JSON.parse(new TextDecoder().decode(raw));
  files=data.files.map(([name,unit,total,,modified],id)=>({id,name,unit,total,modified,month:date(modified).slice(0,7),text:norm(name),train:name.startsWith('训练记录/'),items:[]}));
  rows=data.rows.map(([id,site,title,url,refs])=>{
   const row={id,site,title,url,refs:refs.slice().sort(([a],[b])=>newest(files[a],files[b])),text:norm([id,site,title,url].join(' '))};
   for(const [j,loc,kind] of refs)files[j].items.push({row,loc,kind});
   return row;
  });
  $('pw').value='';$('status').textContent='';
  $('gate').hidden=true;$('app').hidden=$('lock').hidden=false;
  $('site').innerHTML=opts([['','全部平台'],...Array.from(new Set(rows.map(r=>r.site))).sort().map(s=>[s,s])]);
  months();switchView(true);
 }catch(err){
  $('status').textContent=!crypto.subtle?'请通过 HTTPS 打开页面。':err.name==='OperationError'?'密码不正确，请重试。':'未能加载索引，请刷新重试。';
  $('pw').select();
 }finally{b.disabled=false}
};
$('lock').onclick=()=>location.reload();
function switchView(mode,selected=null){
 if(sel!==null&&selected===null)$('q').value='';
 byFile=mode;sel=selected;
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
  results=available.filter(r=>!site||r.site===site).map(r=>({...r,items:r.refs.filter(([j])=>allowed.has(j)&&(r.text.includes(q)||files[j].text.includes(q)))}))
   .filter(r=>r.items.length>=(sort==='multi'?2:1));
 }
 results.sort(byFile&&['time','empty'].includes(sort)?newest:(a,b)=>((sort==='freq'||sort==='multi')&&b.items.length-a.items.length)||coll.compare(a.name||a.id,b.name||b.id));
 paint();
}
const tag=s=>'<span class="tag" data-s="'+esc(s)+'">'+esc(s)+'</span>';
const title=r=>'<span class="code">'+esc(r.id)+'</span>'+esc(r.title);
const link=(r,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+text+' ↗</a>';
const pos=(j,l,k)=>'<span>'+(!l?'':l==='0'?'文件名':files[j].unit+' '+esc(l))+'</span><em>'+esc(k)+'</em>';
function expand(r){
 if(!r.items.length)return '<p>尚未识别出可定位的公开题目，请对照原件核对。</p>';
 if(byFile)return r.items.slice().sort((a,b)=>(parseInt(a.loc)||Infinity)-(parseInt(b.loc)||Infinity)).map(x=>'<div class="ref">'+link(x.row,title(x.row))+pos(r.id,x.loc,x.kind)+'</div>').join('');
 return '<div class="open">'+link(r,'打开原题')+'</div>'+r.items.map(([j,l,k])=>'<div class="ref"><button data-file="'+j+'">'+esc(files[j].name)+'<time>'+date(files[j].modified)+'</time></button>'+pos(j,l,k)+'</div>').join('');
}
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
$('list').onclick=e=>{if(e.target.dataset.file!==undefined)switchView(true,+e.target.dataset.file)};
$('byId').onclick=()=>switchView(false);
$('byFile').onclick=()=>switchView(true);
$('q').oninput=()=>{sel=null;filter()};
$('scope').onchange=()=>{months();$('month').onchange()};
$('month').onchange=()=>{if(sel!==null)$('q').value='';sel=null;filter()};
$('site').onchange=()=>{if($('sort').value==='empty')$('sort').value='name';filter()};
$('sort').onchange=()=>{if($('sort').value==='empty')$('site').value='';filter()};
$('reset').onclick=()=>{$('month').value='';$('site').value=$('q').value='';switchView(byFile)};
document.onkeydown=e=>{if(e.key==='/'&&rows&&document.activeElement!==$('q')){e.preventDefault();$('q').focus()}};
