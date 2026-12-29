import {g,at,terrain,names,colors,types,tech,city,unit,towns,army,active,has,goal,points,relation,remaining,truce,pact,fresh,restore,observe,paths,move,rest,canSettle,settle,targets,damage,attack,build,upgrade,research,income,next,check,log} from './world.js'
import {draw,bind,focus,zoom,fit} from './map.js'
import {login} from '../auth.js'
const $=s=>document.querySelector(s)
const storage='oi-atlas-v1'
let sel,tab='tile',v,reachable,attackable,msg='',saved=true
const btn=(a,t,disabled=false,cls='')=>'<button data-a="'+a+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+t+'</button>'
const wide=(a,t,off)=>btn(a,t,off,'wide')
const box=s=>'<div class="box">'+s+'</div>'
const row=(a,b)=>'<div class="row">'+a+b+'</div>'
const badge=f=>'<b><i class="dot" style="background:'+(colors[f]||'#9c8b69')+'"></i>'+(names[f]||'自由城')+'</b>'
const ready=()=>army(0).filter(u=>u.mp)
const delta=n=>n>=0?'+'+n:n
function persist(){
 try{localStorage.setItem(storage,JSON.stringify(g));saved=true}catch{saved=false}
}
function modal(title,body){
 $('article').innerHTML='<h2>'+title+'</h2>'+body
 if(!$('#popup').open)$('#popup').showModal()
}
function start(count=5,limit=70){
 fresh(crypto.getRandomValues(new Uint32Array(1))[0],count,limit)
 tab='tile';sel=army(0)[1].i;msg='白点可移动 · 点击地块派遣游骑'
 render();focus(sel)
}
function status(){
 const a=g.factions[0],r=income(0)
 const stat=(label,value)=>'<div><small>'+label+'</small><b>'+value+'</b></div>'
 $('#status').innerHTML=stat('回合',g.turn+' / '+g.limit)+stat('金币',a.gold+' <small style="display:inline">'+delta(r.gold)+'</small>')+stat('研究',a.science+' <small style="display:inline">'+delta(r.science)+'</small>')+stat('王都',towns(0).filter(c=>c.cap).length+' / '+goal())+stat('国力',points(0))+'<small class="save">'+(saved?'已自动保存至此浏览器':'存档失败，请检查本地存储')+'<br>地图种子 '+g.initial+'</small>'
 $('#idle').textContent='待命部队 '+ready().length
 $('#idle').disabled=!ready().length||!!g.end
 $('#turn').textContent=g.end?'新战局':'结束回合 →'
 $('#bulletin').innerHTML='<span>'+g.news[0]+'</span>'+btn('news','战报 '+g.news.length)
}
function tile(){
 const [x,y]=at(sel),seen=g.seen[sel]
 const c=seen?.lv?seen:null,u=v.has(sel)&&unit(sel)
 let s='<div class="kicker">HEX　'+(x+1)+' · '+(y+1)+'</div>'
 if(!seen)return s+'<h2>未探明区域</h2><p>派出游骑靠近这里，或与邻国结盟获取视野。金色王冠标记王都位置。</p>'
 s+='<h2>'+(c?(c.cap?'♛ ':'')+c.name+' · '+c.lv+' 级':terrain[g.map[sel]])+'</h2>'
 if(!v.has(sel))return s+'<p>上次侦察时的情报。当前无视野。</p>'
 if(u){
  s+=box(row(badge(u.f),'<b>'+types[u.kind].name+' · '+u.hp+' / '+types[u.kind].hp+' 生命</b>')+
    '<div class="hp"><i style="width:'+u.hp/types[u.kind].hp*100+'%"></i></div>'+
    '<p>攻击 '+(types[u.kind].atk+Number(has(u.f,3)))+'　射程 '+types[u.kind].range+'　移动力 '+u.mp+'</p>'+
    (u.f===0?row(btn('rest','休整',!u.mp),btn('settle','建城 · 42 金',!canSettle(u)))+
    '<small>建城须距所有城市至少 3 格，且有移动力。</small>':
    row(relation(0,u.f),btn('treaty','外交'))))
 }
 if(c&&c.f===0){
  const a=g.factions[0],busy=c.built===g.turn
  s+=box('<h3>城务 · '+terrain[g.map[sel]]+'</h3><p>'+(busy?'本回合已建设或接管。':u?'移走驻军后可招募。':'新兵下一回合行动。')+'</p>'+
  types.map((t,i)=>wide('train:'+i,t.name+' · '+t.cost+' 金　'+(i===2&&!has(0,2)?'需复合弓':'攻 '+t.atk+' / 移 '+t.move),busy||u||a.gold<t.cost||i===2&&!has(0,2))).join('')+
  (c.lv<3?wide('upgrade','升级城市 · '+upgrade(c)+' 金',busy||a.gold<upgrade(c)):'<small>城市已满级</small>'))
 }else if(c){
  s+=box(badge(c.f)+'<p>'+(c.f<0?'派部队进入即可接管。':relation(0,c.f)+' · 交战后击败驻军并进入城市即可接管。')+'</p>'+(c.f>=0?btn('treaty','外交'):''))
 }
 if(!c)s+=box('<p>'+['海域不可通行。','平原消耗 1 点移动力。','穿林消耗 2 点移动力，受到的伤害减少 1。','山脉不可通行。','涉水消耗 2 点移动力，邻接城市研究产出增加 1。','进入消耗 1 点移动力，受到的伤害减少 1，邻城金币产出增加 2。'][g.map[sel]]+'</p>')
 if(attackable.length)s+=box('<h3>射程内的目标</h3>'+attackable.map(i=>wide('strike:'+i,names[unit(i).f]+' '+types[unit(i).kind].name+' · 预计伤害 '+damage(u,unit(i)))).join(''))
 if(!u||u.f)s+=wide('idle','选择待命部队',!ready().length)
 return s
}
function panel(){
 if(tab==='tile')return tile()
 if(tab==='empire')return '<h2>青屿领地</h2><p>选择城镇或部队，定位到地图。</p>'+box('<h3>城市 '+towns(0).length+'</h3>'+towns(0).map(c=>wide('go:'+c.i,(c.cap?'♛ ':'')+c.name+' · '+c.lv+' 级')).join(''))+box('<h3>军队 '+army(0).length+'</h3>'+army(0).map(u=>wide('go:'+u.i,types[u.kind].name+' · 生命 '+u.hp+'　'+(u.mp?'待命':'已行动'))).join(''))
 if(tab==='science')return '<h2>研究院</h2><p>积累研究点，选择科技即可生效。</p>'+tech.map(([name,cost,note,req],i)=>{
  const need=req!=null&&!has(0,req)
  return box(row('<b>'+name+'</b>',btn('learn:'+i,has(0,i)?'已掌握':need?'需'+tech[req][0]:cost+' 研究',has(0,i)||need||g.factions[0].science<cost))+'<p>'+note+'</p>')
 }).join('')
 return '<h2>诸国议会</h2><p>盟约维持 10 回合，共享视野，双方每回合各得 2 金。停战保护 4 回合。</p>'+g.factions.map((_,i)=>{
  const r=relation(0,i),cash=g.factions[0].gold
  return box(row(badge(i),'<small>'+(active(i)?r+' · '+points(i)+' 国力':'已出局')+'</small>')+'<p>王都 '+towns(i).filter(c=>c.cap).length+'　城市 '+towns(i).length+'</p>'+
   (!i||!active(i)?'':r==='交战'?btn('peace:'+i,'停战 · 18 金',cash<18):r==='盟友'?'剩余 '+remaining(0,i)+' 回合':row(btn('ally:'+i,'结盟 · 25 金',cash<25),btn('war:'+i,truce(0,i)?'休战 '+truce(0,i)+' 回合':'宣战',!!truce(0,i)))))
 }).join('')
}
function render(){
 v=observe()
 const u=unit(sel)
 const control=u?.f===0&&u.mp&&!g.end
 reachable=control?paths(u,v):new Map()
 attackable=control?targets(u).map(x=>x.i):[]
 persist();status()
 for(const b of document.querySelectorAll('nav button'))b.classList.toggle('on',b.dataset.a===tab)
 $('#content').innerHTML=panel()
 $('#message').textContent=g.end||msg||(attackable.length?'点击红框目标攻击':reachable.size?'白点可移动 · 红框可攻击':'点击己方城市或部队 · 拖动地图')
 draw({sel,v,reachable,attackable})
}
function finish(){
 if(check()){
  render()
  modal(g.end,'<p>坚持了 '+g.turn+' 回合，青屿国力 '+points(0)+'，控制 '+towns(0).length+' 座城。</p>'+btn('new','开启新战局',false,'gold'))
 }else render()
}
function select(i,locate=false){
 msg='';tab='tile'
 if(!locate&&!g.end&&reachable.has(i)){
  move(unit(sel),i,reachable)
  msg=city(i)?'已进驻 '+city(i).name:'部队已移动'
 }else if(!locate&&!g.end&&attackable.includes(i)){
  attack(unit(sel),unit(i));msg=g.news[0]
  finish();return
 }
 sel=i;$('#content').scrollTop=0
 finish()
 if(locate)focus(i)
}
function help(){
 modal('群岛纪 · 作战手册',`<h3>如何获胜</h3><p>占领 ${goal()} 座带王冠的王都，或成为唯一幸存的国家。第 ${g.limit} 回合结束时国力最高者胜，同分按国家初始顺序。失去最后一座城市即出局。</p>
 <h3>从这里开始</h3><p>点击白点移动当前部队，拖动或滚轮浏览地图。游骑适合探索，进入自由城即可接管。移出首都卫队后可训练新兵。点击「待命部队」依次选择尚可行动的部队。</p>
 <h3>交战</h3><p>前 12 回合电脑不会主动向你宣战。在外交页宣战后，点击红色目标进攻。移动后还有移动力就能攻击，攻击结束该部队本回合行动。射程内幸存守军以半伤反击，向上取整。击败驻军会暂停该城一次建设，派部队进入空城即可占领。</p>
 <p>密林和矿丘减伤 1，城防按等级减伤，至少造成 1 点伤害。休整恢复 2 点生命，在城里额外恢复 2 点。</p>
 <h3>建设与科技</h3><p>城市每回合可训练或升级一次。部队也能在距已有城市至少 3 格的地方建城。每城产出 3 + 3 × 等级的金币和等级 + 1 的研究点。矿丘和河谷有额外收益。每支部队每回合消耗 1 金。研究点足够时到科技页直接解锁。</p>
 <p>每座城增加 10 国力，每级再加 2，王都额外加 8。科技每项加 3，部队每支加 1。深色区域无当前视野。游戏自动保存于本浏览器，每次新战局会替换旧存档。</p>`)
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-a]')?.dataset.a
 if(!action||!g)return
 const [a,val]=action.split(':'),n=Number(val)
 const u=unit(sel),c=city(sel)
 msg=''
 if(a==='help')return help()
 if(a==='news')return modal('战报',g.news.map(t=>'<p>'+t+'</p>').join(''))
 if(a==='new'||a==='turn'&&g.end)return modal('新战局','<label>电脑对手<select id="count">'+[4,5,6,7,8].map(i=>'<option '+(i===g.count?'selected':'')+'>'+i+'</option>').join('')+'</select></label><label>回合上限<select id="limit"><option>40</option><option selected>70</option><option>100</option></select></label><p>将生成新地图，替换此浏览器中的当前战局。</p>'+btn('begin','确认开局',false,'gold'))
 if(a==='begin'){$('#popup').close();start(+$('#count').value,+$('#limit').value);return}
 if(a==='plus'||a==='minus')return zoom(a==='plus'?1.2:1/1.2)
 if(a==='fit')return fit()
 if(a==='home')return focus(sel)
 if(a==='go')return select(n,true)
 if(['science','empire','tile','treaty'].includes(a)){tab=a;$('#content').scrollTop=0;render();return}
 if(g.end)return
 if(a==='idle'){
  const list=ready()
  if(list.length)return select(list[(list.indexOf(u)+1)%list.length].i,true)
 }
 if(a==='strike')return select(n)
 if(a==='rest'&&u?.f===0&&u.mp)rest(u)
 if(a==='settle'&&u?.f===0&&canSettle(u)){settle(u);msg='新城落成'}
 if(a==='learn'&&research(0,n))msg='已掌握'+tech[n][0]
 if(a==='train'&&c?.f===0&&build(c,n))msg='已招募'+types[n].name
 if(a==='upgrade'&&c?.f===0&&build(c,3))msg='城市已升级'
 if(a==='war'&&!truce(0,n)){
  if(!confirm('向'+names[n]+'宣战？双方将可以攻击彼此的部队和城市。'))return
  pact(0,n,'战')
 }
 if(a==='ally')pact(0,n,'盟')
 if(a==='peace')pact(0,n,'和')
 if(a==='turn'){
  const prev=g.news[0]
  next()
  msg=g.news[0]!==prev?g.news[0]:'第 '+g.turn+' 回合 · 部队已恢复行动'
 }
 finish()
})
await login('../terms.json',$('#login'),$('#logout'))
$('#login')?.remove();$('main').hidden=false
bind(select)
let data
try{data=JSON.parse(localStorage.getItem(storage))}catch{}
if(data?.map?.length===391&&data.towns?.length){
 restore(data);sel=army(0)[0]?.i??towns(0)[0]?.i??195
 render();focus(sel)
}else start()
