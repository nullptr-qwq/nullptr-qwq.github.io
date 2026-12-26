const $=id=>document.getElementById(id);
const fold=t=>String(t).normalize('NFKC').toLowerCase();
const plain=t=>t.replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[*$#\x60]/g,'').replace(/\s+/g,' ').trim();
const cat=['题目','笔记','Tricks','代码','课件'];
export function createHub({rows,files,esc,reader,loadPrivate,notes,codes}){
 const host=$('hub'),cache=new Map();
 let tricks,records,ready,view='',ticket=0;
 const state={search:{q:'',tab:'全部',limit:24},tricks:{q:'',tab:'全部',limit:24}};
 function get(name){
  if(!cache.has(name))cache.set(name,loadPrivate(name+'.json').catch(e=>{cache.delete(name);throw e}));
  return cache.get(name);
 }
 function record(type,title,body,meta,extra){
  return {type,title,body,meta,extra,hay:fold([title,body,meta].join(' ')),key:fold(title)};
 }
 function setupTricks(entries){
  return entries.map(x=>record('Tricks',x.title,x.body,[x.category,x.path,x.book].join(' '),x));
 }
 function build(notes,source,terms){
  const list=tricks.slice();
  for(const r of rows){
   list.push(record('题目',r.id+' '+r.title,r.brief?.[0]||r.notes.map(n=>n.label).join(' '),r.site+' '+r.url,r));
   for(const name of r.code)if(source[name])list.push(record('代码',name,source[name],r.id+' '+r.title,{name,id:r.id}));
  }
  for(const f of files){
   const tags=terms[f.id]||{};
   list.push(record('课件',f.name,f.items.map(x=>x.row.id+' '+x.row.title).join(' '),Object.keys(tags).join(' '),{f,tags}));
  }
  for(const n of notes){
   let i=-1,title=n.title,lines=[],fence='';
   const flush=()=>{
    const body=lines.join('\n').trim();
    if(body)list.push(record('笔记',plain(title),body,n.title+' '+n.month+' '+n.tags.join(' '),{n,i}));
    lines=[];
   };
   for(const line of n.body.split(/\r?\n/)){
    const marker=line.match(/^\s{0,3}(\x60{3,}|~{3,})/);
    if(marker)fence=fence===marker[1][0]?'':fence||marker[1][0];
    const h=!fence&&line.match(/^ {0,3}#{1,6}\s+(.+)/);
    if(h){flush();title=h[1];i++}else lines.push(line);
   }
   flush();
  }
  return list;
 }
 function route(id){
  const mode=id.split('/')[0];
  host.hidden=!['tricks','search'].includes(mode);
  ticket++;
  if(host.hidden){view='';return false}
  view=mode;show(mode,id.split('/')[1],ticket);return true;
 }
 async function show(mode,target,t){
  const knowledge=mode==='tricks',s=state[mode];
  host.innerHTML='<h1>'+(knowledge?'Tricks 知识库':'全站搜索')+'</h1><p class="scopeText">'+(knowledge?'从个人笔记按小节整理，点击条目展开原文。':'搜索题意、笔记正文、Tricks、C++ 源码和课件索引。')+'</p><div class="query"><input id="globalQ" type="search" autocomplete="off" aria-label="关键词" placeholder="'+(knowledge?'查找技巧、算法或例题':'输入题号、关键词或一段代码')+'"><button id="wipe">清空</button></div><div id="pills"></div><p id="hits" role="status">正在解密索引…</p><div id="found"></div><button hidden id="more">显示更多</button>';
  window.scrollTo(0,0);
  const q=$('globalQ');q.value=s.q;
  if(!knowledge)q.focus({preventScroll:true});
  try{
   tricks??=setupTricks(await get('tricks'));
   if(!knowledge){
    ready??=Promise.all([notes(),codes(),get('terms')]).then(a=>build(...a));
    records=await ready;
   }
   if(t!==ticket)return;
   const list=knowledge?tricks:records;
   const tabs=['全部',...(knowledge?[...new Set(tricks.map(x=>x.extra.category))]:cat)];
   let filtered=[],terms=[];
   function render(){
    s.q=q.value;
    terms=fold(s.q).trim().split(/\s+/).filter(Boolean);
    const matches=list.filter(x=>terms.every(w=>x.hay.includes(w)));
    const type=x=>knowledge?x.extra.category:x.type;
    const group=name=>name==='全部'?matches:matches.filter(x=>type(x)===name);
    $('pills').innerHTML=tabs.map(name=>'<button aria-pressed="'+(s.tab===name)+'" data-tab="'+esc(name)+'">'+esc(name)+' '+group(name).length+'</button>').join('');
    filtered=group(s.tab);
    if(terms.length){
     const score=x=>(x.key.split(' ')[0]===terms[0]?100:0)+terms.filter(w=>x.key.includes(w)).length*8+(x.type==='题目'?2:0);
     filtered.sort((a,b)=>score(b)-score(a));
    }
    if(!knowledge&&!terms.length&&s.tab==='全部'){
     $('hits').textContent='输入多个词可同时匹配，或选择分类浏览。课件按文件名、题号和算法关键词检索。';
     $('found').innerHTML='<div class="suggest">'+['QOJ9128','虚树','延迟钦定','线段树','lower_bound','KMP'].map(x=>'<button data-word="'+x+'">'+x+'</button>').join('')+'</div>';
     $('more').hidden=true;return;
    }
    $('hits').textContent=filtered.length?'共 '+filtered.length+' 条 · 显示 '+Math.min(filtered.length,s.limit)+' 条':'没有匹配结果，试试其他关键词。';
    $('found').innerHTML=filtered.slice(0,s.limit).map(card).join('');
    $('more').hidden=filtered.length<=s.limit;
   }
   function highlighted(text){
    if(!terms.length||!text)return esc(text);
    const lower=text.toLowerCase(),spans=[];let k=0;
    while(k<text.length){
     const word=terms.find(w=>lower.startsWith(w,k));
     if(word){spans.push('<mark>'+esc(text.slice(k,k+word.length))+'</mark>');k+=word.length}
     else spans.push(esc(text[k++]));
    }
    return spans.join('');
   }
   function card(x){
    const e=x.extra;
    const text=plain(x.body),pos=Math.max(0,fold(text).indexOf(terms[0]||'')-42);
    let excerpt=(pos?'…':'')+text.slice(pos,pos+145)+(text.length>pos+145?'…':'');
    const label=knowledge?e.category:x.type;
    const top='<span class="kind">'+esc(label)+'</span><b>'+highlighted(x.title.slice(0,180))+'</b>';
    if(x.type==='Tricks')return '<details class="trick" id="entry-'+e.id+'"><summary>'+top+'<small>'+esc(e.path||e.book)+'</small></summary><div class="prose">读取中…</div></details>';
    let action='',meta='';
    if(x.type==='题目'){
     action='<a href="#'+esc(e.id)+'">查看题目 →</a>';meta=e.site+' · '+e.refs.length+' 份资料';
    }else if(x.type==='笔记'){
     action='<a href="/#note/'+encodeURIComponent(e.n.id)+(e.i<0?'':'/'+e.i)+'">阅读原文 →</a>';meta=e.n.title+' · '+e.n.month;
    }else if(x.type==='代码'){
     action='<button data-code="'+esc(e.name)+'">查看代码</button><a href="#'+esc(e.id)+'">题目 →</a>';meta=e.id;
     const lines=x.body.split(/\r?\n/),j=lines.findIndex(l=>terms.some(w=>fold(l).includes(w)));
     if(j>=0)excerpt='L'+(j+1)+'   '+lines[j].slice(0,200);
    }else{
     const found=Object.entries(e.tags).filter(([k])=>terms.some(w=>k.includes(w)));
     action='<button data-file="'+e.f.id+'">查看收录题目 →</button>';meta=e.f.items.length+' 道题';
     if(found.length)excerpt=found.slice(0,5).map(([k,pp])=>k+(e.f.unit==='页'||e.f.unit==='幻灯片'?' · '+e.f.unit+' '+pp.slice(0,10).join(', '):'')).join('　');
    }
    return '<article class="hit"><div>'+top+'</div><p>'+highlighted(excerpt)+'</p><footer>'+esc(meta)+'<span>'+action+'</span></footer></article>';
   }
   let timer;
   q.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(t===ticket){s.limit=24;render()}},120)};
   $('wipe').onclick=()=>{q.value='';s.tab='全部';s.limit=24;render();q.focus()};
   $('pills').onclick=e=>{if(e.target.dataset.tab){s.tab=e.target.dataset.tab;s.limit=24;render()}};
   $('more').onclick=()=>{s.limit+=24;render()};
   $('found').onclick=e=>{if(e.target.dataset.word){q.value=e.target.dataset.word;render()}};
   $('found').addEventListener('toggle',async e=>{
    const d=e.target;
    if(!d.open||!d.matches('details.trick')||d.dataset.ready)return;
    const x=tricks.find(x=>'entry-'+x.extra.id===d.id),box=d.querySelector('.prose');
    const {markdown}=await reader();
    box.innerHTML=markdown(x.body)+'<footer>'+esc(x.extra.book)+'.md　'+x.extra.related.map(id=>'<a href="#'+esc(id)+'">'+esc(id)+'</a>').join('　')+'</footer>';
    d.dataset.ready='1';
   },true);
   if(target&&knowledge){s.tab='全部';s.limit=tricks.length;q.value=''}
   render();
   if(target&&knowledge){const d=$('entry-'+target);if(d){d.open=true;d.scrollIntoView()}}
  }catch(err){ready=null;if(t===ticket)$('hits').textContent='资料加载失败，请刷新重试。';console.error(err)}
 }
 return {route};
}
