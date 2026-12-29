export const rank=c=>Math.floor(c/4), suit=c=>c%4
const range=n=>Array.from({length:n},(_,i)=>i)
export function deal(bridge){
 const deck=range(bridge?52:54)
 for(let i=deck.length-1;i;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 const size=bridge?13:17
 const hands=range(bridge?4:3).map(i=>deck.slice(i*size,(i+1)*size).sort((a,b)=>bridge?suit(b)-suit(a)||b-a:b-a))
 return {hands,kitty:deck.slice(size*hands.length),turn:0,auction:[],bid:0,bidder:-1,passes:0,mult:1,trick:[],won:[0,0],phase:'bid',bridge,plays:[],history:[]}
}
const power=c=>c<52?rank(c):c-39
export const ddRank=power
// Enumerate rank patterns once per turn. Physical suits are interchangeable.
export function moves(hand,last){
 const piles=range(15).map(()=>[])
 for(const c of hand)piles[power(c)].push(c)
 const out=[]
 function put(type,r,cards){
  if(last&&type!=='火箭'&&!(type==='炸弹'&&!['火箭','炸弹'].includes(last.type))&&
   (last.type!==type||last.cards.length!==cards.length||last.r>=r))return
  out.push({type,r,cards})
 }
 function attach(type,r,core,count,width){
  if(last&&(last.type!==type||last.r>=r||last.cards.length!==core.length+width*count))return
  const rest=piles.filter(p=>p.length>=width&&!core.some(c=>power(c)===power(p[0])))
  function choose(i,n,a){
   if(!n)return put(type,r,a)
   for(let j=i;j<rest.length;j++){
    const p=rest[j]
    for(let k=1;k<=Math.min(n,width===1?p.length:1);k++)
     choose(j+1,n-k,a.concat(p.slice(0,k*width)))
   }
  }
  choose(0,count,core)
 }
 for(let i=0;i<15;i++){
  const p=piles[i]
  for(let k=1;k<=p.length;k++)put(['','单张','对子','三张','炸弹'][k],i,p.slice(0,k))
  if(p.length>=3){
   attach('三带一',i,p.slice(0,3),1,1)
   attach('三带二',i,p.slice(0,3),1,2)
  }
  if(p.length===4){attach('四带二',i,p,2,1);attach('四带两对',i,p,2,2)}
  for(let w=1;w<=3;w++){
   let core=[]
   for(let j=i;j<12&&piles[j].length>=w;j++){
    core=core.concat(piles[j].slice(0,w))
    const n=j-i+1
    if(n<[0,5,3,2][w])continue
    put(['','顺子','连对','飞机'][w],j,core)
    if(w===3){
     attach('飞机带单',j,core,n,1)
     attach('飞机带对',j,core,n,2)
    }
   }
  }
 }
 if(piles[13].length&&piles[14].length)put('火箭',14,[52,53])
 return out
}
export const key=cards=>cards.map(power).sort((a,b)=>a-b).join(',')
export function ddChoice(g,options){
 const {turn:t,hands:h,last,landlord:l,leader}=g
 if(!options.length)return null
 const finish=options.find(x=>x.cards.length===h[t].length)
 if(finish)return finish
 const friend=last&&l!==t&&l!==leader
 if(friend&&(h[leader].length<=3||last.r>=8||h[l].length>2))return null
 const danger=h.some((p,i)=>(i===l)!==(t===l)&&p.length<=2)
 const counts=range(15).map(i=>h[t].filter(c=>power(c)===i).length)
 function cost({cards,r,type}){
  const split=counts.reduce((v,n,i)=>{
   const k=cards.filter(c=>power(c)===i).length
   return v+(k&&k<n?(n===4?30:n*2):0)
  },0)
  const block=danger&&type==='单张'
  return split+(block?-r:r)-cards.length*3+cards.filter(c=>power(c)>=12).length*(block?0:4)+(['炸弹','火箭'].includes(type)?45:0)
 }
 const best=options.reduce((a,b)=>cost(a)<=cost(b)?a:b)
 return last&&!danger&&['火箭','炸弹'].includes(best.type)&&h[t].length>6?null:best
}
export function ddBid(h){
 const score=h.reduce((s,c)=>s+(power(c)>=13?3:power(c)===12?2:power(c)===11?0.6:0),0)
 return score>=12?3:score>=9?2:score>=6?1:0
}
export const strain=b=>(b-1)%5,level=b=>Math.ceil(b/5)
export function calls(g){
 let a=[0]
 if(g.bid&&g.bidder%2!==g.turn%2&&g.mult===1)a.push(-1)
 if(g.mult===2&&g.bidder%2===g.turn%2)a.push(-2)
 return a.concat(range(35-g.bid).map(i=>i+g.bid+1))
}
export function bridgeBid(g){
 const h=g.hands[g.turn],points=h.reduce((s,c)=>s+Math.max(0,rank(c)-8),0)
 const lens=range(4).map(i=>h.filter(c=>suit(c)===i).length)
 const longest=lens.lastIndexOf(Math.max(...lens))
 const partner=g.auction.filter(x=>x.i===(g.turn+2)%4&&x.b>0).at(-1)
 if(partner&&level(partner.b)>1)return 0
 if(g.auction.some(x=>x.i===g.turn&&x.b>0))return 0
 if(!partner&&points<12||partner&&points<6)return 0
 const fit=partner&&lens[strain(partner.b)]>=3
 const s=fit?strain(partner.b):Math.min(...lens)>=2&&lens[longest]<=5&&(partner||points>=15)?4:longest
 const total=points+(partner?(strain(partner.b)===4?16:13):0)
 const target=total>=25?(s===4?3:s>=2?4:5):partner&&fit?2:1
 const b=(target-1)*5+s+1
 return b>g.bid?b:0
}
export function bid(g,b){
 const i=g.turn
 g.auction.push({i,b})
 if(b>0){g.bid=b;g.bidder=i;g.mult=1}
 if(b<0)g.mult*=2
 g.passes=b===0?g.passes+1:0
 g.turn=(i+1)%g.hands.length
 if(!g.bridge){
  if(b!==3&&g.auction.length<3)return
  if(!g.bid){g.end='全员不叫，重新发牌';return}
  g.turn=g.landlord=g.bidder
  g.hands[g.turn].push(...g.kitty)
  g.hands[g.turn].sort((a,b)=>b-a)
 }else{
  if(g.passes<(g.bid?3:4))return
  if(!g.bid){g.end='全员不叫，流局';return}
  g.trump=strain(g.bid)
  g.declarer=g.auction.find(x=>x.i%2===g.bidder%2&&x.b>0&&strain(x.b)===g.trump).i
  g.dummy=(g.declarer+2)%4
  g.turn=(g.declarer+1)%4
 }
 g.phase='play'
}
export function legal(g){
 const h=g.hands[g.turn]
 if(!g.trick.length)return h
 const following=h.filter(c=>suit(c)===suit(g.trick[0].c))
 return following.length?following:h
}
function weight(g,c){
 return rank(c)+(suit(c)===g.trump?30:suit(c)===suit(g.trick[0].c)?15:0)
}
export const winner=g=>g.trick.reduce((a,b)=>weight(g,a.c)>weight(g,b.c)?a:b)
export function bridgeChoice(g){
 const a=legal(g).slice().sort((x,y)=>rank(x)-rank(y))
 if(!g.trick.length){
  const len=c=>a.filter(x=>suit(x)===suit(c)).length
  const long=a.reduce((x,y)=>len(x)>len(y)?x:y)
  const line=a.filter(x=>suit(x)===suit(long))
  return rank(long)>=11&&line.length>1&&rank(line.at(-2))===rank(long)-1?long:line[0]
 }
 const high=winner(g)
 if(high.i%2!==g.turn%2){
  const wins=a.filter(c=>weight(g,c)>weight(g,high.c))
  if(wins.length)return g.trick.length===2&&suit(wins[0])!==g.trump?wins.at(-1):wins[0]
 }
 return a.find(c=>suit(c)!==g.trump)??a[0]
}
// Duplicate bridge, neither side vulnerable.
export function score(b,m,taken){
 const s=strain(b),n=level(b),diff=taken-6-n
 if(diff<0)return m===1?50*diff:-(100+200*Math.min(2,-diff-1)+300*Math.max(0,-diff-3))*m/2
 const value=s<2?20:30,base=(n*value+(s===4?10:0))*m
 return base+(base>=100?300:50)+(n===7?1000:n===6?500:0)+(m-1?25*m:0)+diff*(m===1?value:50*m)
}
