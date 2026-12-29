export const W=23,H=17,N=W*H
export const names=['青屿','赤岬','紫庭','金湾','雪杉','暮蓝']
export const colors=['#13766b','#ba4939','#815190','#b57b1d','#598034','#4268aa']
export const terrain=['海湾','草甸','密林','山脉','河谷','矿丘']
export const types=[
 {name:'卫队',hp:12,atk:5,move:2,range:1,cost:22},
 {name:'游骑',hp:9,atk:4,move:4,range:1,cost:29},
 {name:'弓手',hp:8,atk:4,move:2,range:2,cost:32}
]
export const tech=[
 ['驿道',16,'所有部队的移动力增加 1'],
 ['铸币',18,'每座城市每回合多产 3 金'],
 ['复合弓',20,'解锁弓手，可隔一格射击'],
 ['冶炼',32,'所有部队伤害增加 1',1],
 ['医馆',26,'休整时额外恢复 3 点生命',0],
 ['测绘',24,'城市和部队视野增加 1',2]
]
export let g
export const at=i=>[i%W,Math.floor(i/W)]
export const xy=i=>{const [x,y]=at(i);return [x+(y%2)*.5,y*Math.sqrt(.75)]}
const cube=i=>{const [x,y]=at(i);return [x-Math.floor(y/2),y]}
export function dist(i,j){
 const [a,b]=cube(i),[c,d]=cube(j)
 return Math.max(Math.abs(a-c),Math.abs(b-d),Math.abs(a+b-c-d))
}
const ids=Array.from({length:N},(_,i)=>i)
export const near=ids.map(i=>ids.filter(j=>dist(i,j)===1))
export const pass=i=>![0,3].includes(g.map[i])
export const city=i=>g.towns.find(c=>c.i===i)
export const unit=i=>g.units.find(u=>u.i===i)
export const towns=f=>g.towns.filter(c=>c.f===f)
export const army=f=>g.units.filter(u=>u.f===f)
export const active=f=>towns(f).length>0
export const random=()=>((g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0)/4294967296)
const pick=a=>a[Math.floor(random()*a.length)]
export const has=(f,t)=>g.factions[f]?.tech.includes(t)
export const log=s=>{g.news.unshift('第 '+g.turn+' 回合　'+s);g.news.length=Math.min(100,g.news.length)}
const pair=(a,b)=>[Math.min(a,b),Math.max(a,b)].join('/')
export function relation(a,b){
 if(a===b)return '己方'
 if(a<0||b<0)return '中立'
 const r=g.pacts[pair(a,b)]
 return r===-1?'交战':r>g.turn?'盟友':'和平'
}
export const remaining=(a,b)=>Math.max(0,(g.pacts[pair(a,b)]||0)-g.turn)
export function pact(a,b,kind){
 const r=relation(a,b)
 if(!active(a)||!active(b)||r==='己方'||r==='盟友')return
 const cost=kind==='战'?0:kind==='盟'?25:18
 if(g.factions[a].gold<cost||((kind==='和')!==(r==='交战')))return
 g.factions[a].gold-=cost
 g.pacts[pair(a,b)]=kind==='战'?-1:kind==='和'?0:g.turn+10
 if(kind==='和')g.truce[pair(a,b)]=g.turn+4
 if(a===0||b===0)log(names[a]+'与'+names[b]+({战:'开战',盟:'结为盟友，共享视野 10 回合',和:'停战'}[kind]))
}
export const truce=(a,b)=>Math.max(0,(g.truce[pair(a,b)]||0)-g.turn)
export function fresh(seed,count=5,limit=70){
 g={seed,initial:seed,turn:1,limit,count,units:[],towns:[],pacts:{},truce:{},news:[],seen:{},factions:Array.from({length:count+1},()=>({gold:48,science:8,tech:[]}))}
 const ring=Array.from({length:count+1},(_,j)=>{
  const a=Math.PI+j*2*Math.PI/(count+1)
  return Math.round(8+5.6*Math.sin(a))*W+Math.round(11+8.2*Math.cos(a))
 })
 g.map=ids.map(i=>{
  const [x,y]=at(i),d=Math.hypot((x-11)/11,(y-8)/8)
  if(d>1.12-random()*.24)return 0
  const r=random()
  return r<.12?3:r<.36?2:r<.45?5:1
 })
 let river=11
 for(let y=0;y<H;y++){
  const i=y*W+river
  if(g.map[i])g.map[i]=4
  if(random()<.65)river+=y%2?1:-1
 }
 // Connect every start to the interior even when the coastline isolates a peninsula.
 ring.forEach((i,f)=>{
  let j=i
  while(j!==195){
   if(!pass(j))g.map[j]=1
   j=pick(near[j].filter(k=>dist(k,195)<dist(j,195)))
  }
  for(const k of near[i])if(!pass(k))g.map[k]=1
  g.map[i]=1
  g.towns.push({i,f,name:names[f],cap:true,lv:1})
  spawn(f,i,0,true)
  spawn(f,pick(near[i]),1,true)
 })
 const connected=new Set([ring[0]])
 for(const i of connected)for(const k of near[i])if(pass(k))connected.add(k)
 for(const n of ['白沙','松原','鹭川','长风','南浦','寒泉','苍梧','北望','星港','云台']){
  const spots=[...connected].filter(i=>g.towns.every(c=>dist(i,c.i)>=4))
  if(!spots.length)break
  g.towns.push({i:pick(spots),f:-1,name:n,lv:1})
 }
 log('青屿启航。选中部队，向浅色标记的地块进发。')
 observe()
 return g
}
export function restore(data){g=data}
export function vision(f){
 const v=new Set()
 for(const o of [...g.towns,...g.units]){
  if(o.f!==f&&relation(o.f,f)!=='盟友')continue
  const r=(o.lv?3:o.kind===1?3:2)+Number(has(f,5))
  for(const i of ids)if(dist(i,o.i)<=r)v.add(i)
 }
 return v
}
export function observe(){
 const v=vision(0)
 for(const i of v)g.seen[i]=city(i)?{...city(i)}:true
 return v
}
export function income(f){
 const cs=towns(f)
 const trade=g.factions.filter((_,i)=>active(i)&&relation(f,i)==='盟友').length*2
 const gold=cs.reduce((n,c)=>n+c.lv*3+3+(has(f,1)?3:0)+near[c.i].filter(i=>g.map[i]===5).length*2,0)+trade-army(f).length
 const science=cs.reduce((n,c)=>n+1+c.lv+Number(near[c.i].some(i=>g.map[i]===4)),0)
 return {gold,science}
}
export const speed=u=>types[u.kind].move+Number(has(u.f,0))
function spawn(f,i,kind,ready=false){
 const u={f,i,kind,hp:types[kind].hp,mp:0}
 if(ready)u.mp=speed(u)
 g.units.push(u)
}
export const upgrade=c=>24*c.lv
export function build(c,k){
 const a=g.factions[c.f],cost=k===3?upgrade(c):types[k].cost
 if(!a||a.gold<cost||c.built===g.turn)return false
 if(k===3){
  if(c.lv>=3)return false
  c.lv++
 }else{
  if(unit(c.i)||k===2&&!has(c.f,2))return false
  spawn(c.f,c.i,k)
 }
 c.built=g.turn;a.gold-=cost
 return true
}
export function research(f,t){
 const a=g.factions[f],p=tech[t]
 if(has(f,t)||a.science<p[1]||p[3]!=null&&!has(f,p[3]))return false
 a.science-=p[1];a.tech.push(t)
 if(t===0)army(f).forEach(u=>{if(u.mp)u.mp++})
 return true
}
export const canSettle=u=>u.mp>0&&g.factions[u.f].gold>=42&&g.towns.every(c=>dist(c.i,u.i)>=3)
export function settle(u){
 if(!canSettle(u))return
 g.towns.push({i:u.i,f:u.f,lv:1,name:names[u.f]+'·'+(g.towns.length+1),built:g.turn})
 g.factions[u.f].gold-=42;u.mp=0
}
export function rest(u){
 u.hp=Math.min(types[u.kind].hp,u.hp+2+(city(u.i)?2:0)+(has(u.f,4)?3:0));u.mp=0
}
const enter=(f,i)=>{const c=city(i);return !c||c.f===f||c.f<0||relation(f,c.f)==='交战'}
const cost=i=>[2,4].includes(g.map[i])?2:1
// Weighted shortest paths; entering a foreign city ends movement.
export function paths(u,v,far=false){
 const d=new Map([[u.i,0]]),q=[u.i]
 while(q.length){
  q.sort((a,b)=>d.get(b)-d.get(a))
  const i=q.pop()
  if(!far&&i!==u.i&&city(i)&&city(i).f!==u.f)continue
  for(const j of near[i]){
   const n=d.get(i)+cost(j)
   if(!pass(j)||!enter(u.f,j)||!far&&(n>u.mp||!v.has(j)||unit(j))||n>=(d.get(j)??Infinity))continue
   d.set(j,n);q.push(j)
  }
 }
 d.delete(u.i)
 return d
}
export function move(u,i,d){
 const c=city(i)
 if(!d.has(i)||unit(i)||!enter(u.f,i))return
 u.mp-=d.get(i);u.i=i
 if(c&&c.f!==u.f){
  const old=c.f
  c.f=u.f;c.built=g.turn;u.mp=0
  if(old===0||u.f===0||c.cap)log(names[u.f]+'接管了'+c.name)
  if(old>=0&&!active(old)){
   g.units=g.units.filter(a=>a.f!==old)
   log(names[old]+'退出战局')
  }
 }
}
export function targets(u){
 return g.units.filter(e=>relation(u.f,e.f)==='交战'&&dist(u.i,e.i)<=types[u.kind].range)
}
export function damage(u,e){
 return Math.max(1,types[u.kind].atk+Number(has(u.f,3))-(city(e.i)?.lv||0)-Number([2,5].includes(g.map[e.i])))
}
export function attack(u,e){
 if(!u.mp||!targets(u).includes(e))return
 const n=damage(u,e)
 e.hp-=n;u.mp=0
 if(e.hp<=0&&city(e.i))city(e.i).built=g.turn+Number(!e.f)
 if(e.hp>0&&dist(e.i,u.i)<=types[e.kind].range)u.hp-=Math.ceil(damage(e,u)/2)
 if(!u.f||!e.f)log(names[u.f]+types[u.kind].name+'攻击'+names[e.f]+types[e.kind].name+'，造成 '+n+' 点伤害'+(e.hp<=0?'，目标被击败':u.hp<=0?'，遭反击被击败':''))
 g.units=g.units.filter(x=>x.hp>0)
}
export const points=f=>towns(f).reduce((s,c)=>s+10+c.lv*2+(c.cap?8:0),0)+army(f).length+g.factions[f].tech.length*3
export const goal=()=>Math.ceil((g.count+1)*.6)
export function check(){
 const ids=g.factions.map((_,i)=>i).filter(active).sort((a,b)=>points(b)-points(a))
 const w=ids.find(f=>towns(f).filter(c=>c.cap).length>=goal())
 if(!active(0))g.end='青屿失守 · 本局结束'
 else if(w!=null||ids.length===1||g.turn>g.limit){
  const best=w??ids[0]
  g.end=(best===0?'你赢了！':names[best]+'获胜')+(w!=null?' · 王都胜利':' · 国力胜利')
  g.turn=Math.min(g.turn,g.limit)
 }
 return g.end
}
function bot(f){
 const a=g.factions[f]
 for(const k of [1,0,2,3,4,5])if(research(f,k))break
 const v=vision(f),enemy=h=>relation(f,h)==='交战'
 const others=g.factions.map((_,i)=>i).filter(i=>i!==f&&active(i))
 const distance=h=>Math.min(...towns(f).flatMap(c=>towns(h).map(t=>dist(c.i,t.i))))
 const candidates=others.filter(i=>!truce(i,f)&&relation(i,f)==='和平'&&
   (i!==0||g.turn>12&&!others.some(j=>relation(0,j)==='交战')))
 const rival=pick(candidates.filter(i=>distance(i)===Math.min(...candidates.map(distance))))
 if(g.turn>6&&rival!=null&&!others.some(enemy)&&random()<.25)pact(f,rival,'战')
 if(g.turn%9===0&&f>1&&rival>0&&random()<.4)pact(f,rival,'盟')
 for(const u of army(f)){
  if(!u.mp)continue
  const shoot=()=>targets(u).sort((a,b)=>a.hp-b.hp)[0]
  if(shoot()){attack(u,shoot());continue}
  if(u.hp<=4&&random()<.84){rest(u);continue}
  if(canSettle(u)&&towns(f).length<4&&random()<.27){settle(u);continue}
  const d=paths(u,v)
  if(!d.size)continue
  const goals=[...g.towns.filter(c=>c.f<0&&v.has(c.i)||enemy(c.f)&&c.cap||v.has(c.i)&&enemy(c.f)),...g.units.filter(e=>v.has(e.i)&&enemy(e.f))]
  const dest=goals.sort((x,y)=>dist(u.i,x.i)-dist(u.i,y.i))[0]
  let j=pick([...d.keys()])
  if(dest){
   const route=paths({...u,i:dest.i},v,true)
   route.set(dest.i,0)
   const value=k=>(route.get(k)??1000)+(unit(dest.i)&&dist(k,dest.i)<=types[u.kind].range&&d.get(k)<u.mp?-5:0)
   j=[...d.keys()].sort((x,y)=>value(x)-value(y))[0]
  }
  move(u,j,d)
  if(u.mp&&shoot())attack(u,shoot())
  if(check())return
 }
 for(const c of towns(f)){
  if(army(f).length<Math.min(9,2+towns(f).length)&&!unit(c.i)){
   build(c,has(f,2)&&random()<.38?2:random()<.28?1:0)
  }else if(a.gold>=upgrade(c)+15)build(c,3)
 }
}
export function next(){
 for(let i=1;i<=g.count;i++)if(active(i)){
  bot(i)
  if(check())return
 }
 g.turn++
 if(check())return
 g.factions.forEach((a,f)=>{
  if(!active(f))return
  const r=income(f)
  a.gold=Math.max(0,a.gold+r.gold);a.science+=r.science
 })
 for(const u of g.units)u.mp=speed(u)
 observe()
}
