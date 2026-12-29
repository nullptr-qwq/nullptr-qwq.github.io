import {g,W,H,N,xy,near,dist,city,unit,colors,relation,has} from './world.js'
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const mini=document.querySelector('#mini')
const R=36,D=Math.sqrt(3)*R,worldW=W*D+D/2,worldH=(H-1)*1.5*R+2*R
let w,h,z=1,cx=0,cy=0,state
const pos=i=>{const [x,y]=xy(i);return [D*x+D/2,y*R*1.5+R]}
const pal=['#478393','#b9c980','#86aa70','#b7b49b','#9aba85','#ddbc77']
const hex=Array.from({length:6},(_,i)=>[R*Math.cos(Math.PI*(i/3-.5)),R*Math.sin(Math.PI*(i/3-.5))])
const poly=(a,col,line,width=1)=>{
 ctx.beginPath();for(const [x,y] of a)ctx.lineTo(x,y)
 if(col){ctx.closePath();ctx.fillStyle=col;ctx.fill()}
 if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}
}
function circle(x,y,r,c,l,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
 if(l){ctx.strokeStyle=l;ctx.lineWidth=width;ctx.stroke()}
}
function rect(x,y,a,b,c){ctx.fillStyle=c;ctx.fillRect(x,y,a,b)}
function text(s,x,y,size,color='#fff9de'){
 ctx.fillStyle=color;ctx.font='bold '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y)
}
function mountain(x,y,s){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s)
 poly([[-17,9],[0,-17],[17,9]],'#716e62')
 poly([[-17,9],[0,-17],[-3,9]],'#e1dac2')
 poly([[-8,-5],[0,-17],[8,-5],[2,-8],[-2,-5],[-3,-9]],'#fffae9')
 ctx.restore()
}
function tree(x,y,s){
 rect(x-1,y-4,2,6,'#604b33')
 for(let j=0;j<2;j++){
  const b=y-3-j*5*s
  poly([[x-6*s,b],[x,b-12*s],[x+6*s,b]],'#255943')
  poly([[x-6*s,b],[x,b-12*s],[x,b-1]],'#427657')
 }
}
function surface(i){
 const t=g.map[i]
 poly(hex,pal[t],'#304d4150',1)
 if(!t){
  for(let j=0;j<3;j++){
   const x=(i*17+j*29)%34-17,y=j*12-12
   poly([[x-6,y],[x-2,y-1],[x+2,y+1],[x+6,y]],null,'#c4f6ef66',1.4)
  }
  return
 }
 for(let a=0;a<6;a++){
  const p=hex[a],q=hex[(a+1)%6]
  const adj=near[i].find(k=>{const [x,y]=pos(k),[X,Y]=pos(i);return Math.abs(x-X-p[0]-q[0])<1&&Math.abs(y-Y-p[1]-q[1])<1})
  if(adj!=null&&!g.map[adj])poly([p,q],null,'#f7e6ac',4)
 }
 if(t===1||t===4)for(let a=0;a<5;a++){
  const x=(17*i+29*a)%40-20,y=(i*23+a*11)%36-18
  poly([[x-2,y-3],[x,y],[x+2,y-5]],null,'#65854580',1.3)
 }
 if(t===4){
  const rivers=near[i].filter(j=>g.map[j]===4)
  for(const j of rivers){
   const [x,y]=pos(j),[X,Y]=pos(i)
   const path=[[0,0],[i%2?5:-5,(y-Y)/5],[(x-X)*.51,(y-Y)*.51]]
   poly(path,null,'#e4dcb3',10);poly(path,null,'#57a5b8',7)
  }
 }
 if(t===2)for(const [x,y,s] of [[-10,0,.9],[6,-4,1],[16,11,.92],[-15,16,.8],[0,19,1.15]])tree(x,y,s)
 if(t===3){mountain(9,-6,.84);mountain(-9,4,1);mountain(9,11,.83)}
 if(t===5){mountain(-6,1,.8);mountain(8,6,.65);for(const x of [-8,0,8])circle(x,13,4,'#ffdb72','#88642d')}
}
function castle(c){
 const color=colors[c.f]||'#716054'
 rect(-15,-7,30,17,'#514737')
 for(const x of [-12,0,12]){
  const y=x?-11:-17
  rect(x-5,y,10,10-y,'#fff0c9');rect(x+1,y,4,10-y,'#c0ac89')
  poly([[x-7,y],[x,y-8],[x+7,y]],color)
  rect(x-1,y+4,2,5,'#494835')
 }
 rect(-3,3,6,7,'#483a34')
 const s=(c.cap?'♛ ':'')+c.name+' '+c.lv
 const l=s.length*6.6+13
 rect(-l/2,10,l,15,color);text(s,0,18,10.5)
}
function piece(u,onTown){
 ctx.save()
 if(onTown)ctx.translate(16,-12)
 const color=colors[u.f]
 circle(0,2,16,'#102f37aa')
 circle(0,0,15,color,u.f===0&&u.mp?'#fff9c4':'#e5dac7',2)
 text(['卫','骑','弓'][u.kind],0,-1,15)
 rect(-13,12,26,4,'#302e2b')
 rect(-12,13,24*u.hp/[12,9,8][u.kind],2,'#a9ed93')
 if(!u.f&&u.mp)circle(12,-11,4,'#ffcb5a','#43361f')
 ctx.restore()
}
function clamp(){
 z=Math.max(Math.min(w/worldW,h/worldH,.85),Math.min(1.85,z))
 const dx=Math.min(worldW/2,Math.max(0,w/2/z-55))
 const dy=Math.min(worldH/2,Math.max(0,h/2/z-65))
 cx=Math.max(dx,Math.min(worldW-dx,cx));cy=Math.max(dy,Math.min(worldH-dy,cy))
}
export function focus(i){[cx,cy]=pos(i);draw()}
export function zoom(f,x=w/2,y=h/2){
 const old=z;z*=f;clamp()
 cx+=(x-w/2)*(1/old-1/z);cy+=(y-h/2)*(1/old-1/z);draw()
}
export function fit(){cx=worldW/2;cy=worldH/2;z=Math.min(w/worldW,h/worldH);draw()}
function overview(){
 const c=mini.getContext('2d')
 c.setTransform(mini.width/worldW,0,0,mini.height/worldH,0,0)
 c.clearRect(0,0,worldW,worldH)
 for(let i=0;i<N;i++){
  if(!g.map[i])continue
  const [x,y]=pos(i)
  c.fillStyle=state.v.has(i)?pal[g.map[i]]:g.seen[i]?'#60746c':'#344e54'
  c.fillRect(x-D/2,y-27,D+1,55)
 }
 for(const t of g.towns){
  if(!t.cap&&!g.seen[t.i]?.lv)continue
  const [x,y]=pos(t.i)
  c.fillStyle=colors[g.seen[t.i]?.f]||'#efd391'
  c.strokeStyle='#fff5cc';c.lineWidth=6
  c.beginPath();c.arc(x,y,t.cap?28:18,0,Math.PI*2);c.fill();c.stroke()
 }
 c.strokeStyle='#fff';c.lineWidth=9
 c.strokeRect(cx-w/2/z,cy-h/2/z,w/z,h/z)
}
mini.onclick=e=>{
 cx=worldW*e.offsetX/mini.clientWidth;cy=worldH*e.offsetY/mini.clientHeight
 z=Math.max(z,.95);draw()
}
export function draw(s){
 if(s)state=s
 if(!state)return
 clamp()
 overview()
 const {v,sel,reachable,attackable}=state
 const scale=canvas.width/w
 ctx.setTransform(scale,0,0,scale,0,0)
 ctx.fillStyle='#173c48';ctx.fillRect(0,0,w,h)
 ctx.translate(w/2,h/2);ctx.scale(z,z);ctx.translate(-cx,-cy)
 ctx.lineJoin='round';ctx.lineCap='round'
 const tiles=[]
 for(let i=0;i<N;i++){
  const [x,y]=pos(i)
  if(Math.abs(x-cx)>w/2/z+R||Math.abs(y-cy)>h/2/z+R)continue
  tiles.push(i)
  ctx.save();ctx.translate(x,y)
  surface(i)
  if(!g.seen[i])poly(hex,'#183244bc','#a5bdac17')
  else{
   const owners=[i,...near[i]].map(k=>g.seen[k]).filter(c=>c?.f>=0)
   if(owners.length&&g.map[i]&&g.map[i]!==3)poly(hex,colors[owners[0].f]+'33',colors[owners[0].f]+'99',1.5)
  }
  ctx.restore()
 }
 for(const i of tiles){
  ctx.save();ctx.translate(...pos(i))
  const c=g.seen[i]
  if(c&&!v.has(i))poly(hex,'#13294173')
  if(reachable.has(i)){
   poly(hex,'#fff7c944','#fff4c4',1.6)
   circle(0,c?.lv?-27:0,5,'#ffffe2','#326059',1.4)
  }
  if(attackable.includes(i))poly(hex,'#ef563733','#ff6544',4)
  if(sel===i)poly(hex,'#fff7aa15','#ffdb72',4)
  ctx.restore()
 }
 for(const i of tiles){
  ctx.save();ctx.translate(...pos(i))
  const c=g.seen[i],u=v.has(i)&&unit(i)
  if(c?.lv){
   if(!v.has(i))ctx.globalAlpha=.62
   castle(c)
  }else if(!c&&city(i)?.cap)text('♛',0,0,22,'#ddc58c')
  if(u)piece(u,c?.lv)
  ctx.restore()
 }
}
export function bind(select){
 const resize=()=>{
  w=canvas.clientWidth;h=canvas.clientHeight
  const ratio=Math.min(2,devicePixelRatio||1)
  canvas.width=w*ratio;canvas.height=h*ratio;draw()
 }
 resize();new ResizeObserver(resize).observe(canvas)
 let drag
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,cx,cy,id:e.pointerId}
 }
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>5)drag.moved=true
  if(drag.moved){cx=drag.cx-dx/z;cy=drag.cy-dy/z;draw()}
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const click=!drag.moved;drag=null
  if(!click)return
  const x=(e.offsetX-w/2)/z+cx,y=(e.offsetY-h/2)/z+cy
  for(let i=0;i<N;i++){
   const [a,b]=pos(i),dx=Math.abs(x-a),dy=Math.abs(y-b)
   if(dx<=D/2&&dy+dx/Math.sqrt(3)<=R){select(i);break}
  }
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.87:1.15,e.offsetX,e.offsetY)}
}
