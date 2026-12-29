import {login} from '../auth.js'
import {deal,rank,suit,ddRank,moves,key,ddBid,ddChoice,bridgeBid,bridgeChoice,legal,bid,calls,level,strain,winner,score} from './rules.js'
const $=s=>document.querySelector(s)
let g,timer,selected=[],message='',choices=[],round=0
const suits=['♣','♦','♥','♠','NT']
const name=i=>g.bridge?['南 · 你','西','北 · 搭档','东'][i]:['你','小满','阿岚'][i]
const label=b=>b===0?'不叫':b<0?b===-1?'加倍':'再加倍':g.bridge?level(b)+suits[strain(b)]:b+' 分'
const contract=()=>label(g.bid)+({1:'',2:' ×',4:' ××'}[g.mult])
const face=c=>c>=52?(c===52?'小王':'大王'):(g.bridge?'2 3 4 5 6 7 8 9 10 J Q K A':'3 4 5 6 7 8 9 10 J Q K A 2').split(' ')[rank(c)]
const symbol=c=>c>=52?'★':suits[suit(c)]
const fmt=c=>face(c)+symbol(c)
const human=()=>g.turn===0&&g.dummy!==0||g.bridge&&g.turn===2&&g.declarer%2===0
const btn=(s,a,off=false,cls='')=>'<button data-act="'+a+'" class="'+cls+'" '+(off?'disabled':'')+'>'+s+'</button>'
function card(c,active=false,disabled=false){
 const cls='card '+((c<52?[1,2].includes(suit(c)):c===53)?'red ':'')+(selected.includes(c)?'chosen':'')
 const body='<strong>'+face(c)+'</strong><i>'+symbol(c)+'</i><i aria-hidden="true">'+symbol(c)+'</i>'
 return active?btn(body,'c'+c,disabled,cls):'<span class="'+cls+'">'+body+'</span>'
}
const strip=a=>'<div class="strip">'+a.map(c=>card(c)).join('')+'</div>'
function start(bridge){
 clearTimeout(timer);g=deal(bridge);round=0
 $('#br').classList.toggle('on',bridge);$('#dd').classList.toggle('on',!bridge)
 history.replaceState(null,'',bridge?'#bridge':'#landlord')
 advance()
}
function advance(){
 selected=[];message='';clearTimeout(timer)
 choices=!g.bridge&&g.phase==='play'&&!g.end?moves(g.hands[g.turn],g.last):[]
 render()
 if(g.end)return
 if(g.review){
  timer=setTimeout(()=>{g.trick=[];g.review=false;advance()},1750)
 }else if(!human())timer=setTimeout(auto,800)
}
function auto(){
 if(g.phase==='bid'){
  if(g.bridge)return call(bridgeBid(g))
  const offer=ddBid(g.hands[g.turn])
  return call(offer>g.bid?offer:0)
 }
 if(g.bridge)playBridge(bridgeChoice(g))
 else playDD(ddChoice(g,choices))
}
function call(b){
 const i=g.turn
 g.history.unshift(name(i)+'　'+label(b));bid(g,b)
 if(g.phase==='play')g.history.unshift(g.bridge?name(g.declarer)+' 坐庄 · '+contract():name(g.landlord)+' 成为地主')
 advance()
}
function discard(cards){
 g.hands[g.turn]=g.hands[g.turn].filter(c=>!cards.includes(c))
}
function playDD(m){
 const i=g.turn
 g.history.unshift(name(i)+'　'+(m?m.type+' '+m.cards.map(fmt).join(' '):'不出'))
 g.plays[i]=m||{type:'不出',cards:[]}
 if(m){
  g.last=m;g.leader=i;discard(m.cards)
  if(!g.hands[i].length){
   const won=(i===g.landlord)===(g.landlord===0)
   g.end=(won?'你赢了':'对方获胜')+' · '+name(i)+'出完了牌'
  }
 }
 g.turn=(i+1)%3
 if(g.leader===g.turn){g.last=null;g.plays=[]}
 else if(g.turn!==g.leader)g.plays[g.turn]=null
 advance()
}
function playBridge(c){
 const i=g.turn
 discard([c]);g.trick.push({c,i});g.open=true
 g.turn=(i+1)%4
 if(g.trick.length===4){
  g.turn=winner(g).i;g.won[g.turn%2]++;round++
  g.history.unshift('第 '+round+' 墩　'+g.trick.map(x=>name(x.i)+' '+fmt(x.c)).join('　')+' → '+name(g.turn))
  g.review=true
  if(round===13){
   const side=g.declarer%2,diff=g.won[side]-level(g.bid)-6
   const points=score(g.bid,g.mult,g.won[side])*(side?-1:1)
   g.end=contract()+' '+(diff<0?'宕 '+(-diff):diff?'超 '+diff:'刚好完成')+' · 南北 '+(points>0?'+':'')+points+' 分'
  }
 }
 advance()
}
function seat(i,pos){
 const hand=g.hands[i],m=g.plays[i],b=g.auction.filter(a=>a.i===i).at(-1)
 const role=g.phase==='bid'?'':g.bridge?i===g.declarer?'庄家':i===g.dummy?'明手':'防守':i===g.landlord?'地主':'农民'
 const show=g.open&&i===g.dummy
 return '<div class="seat '+pos+(i===g.turn&&!g.end?' active':'')+'"><b>'+name(i)+'</b>　'+role+' <small>'+hand.length+' 张</small>'+
 (g.phase==='bid'&&b?'<p>'+label(b.b)+'</p>':'')+
 (m?'<p>'+m.type+'</p>'+strip(m.cards):'')+
 (show?'<div class="dummy">'+[3,2,1,0].map(s=>'<div>'+suits[s]+' '+(hand.filter(c=>suit(c)===s).map(face).join(' ')||'—')+'</div>').join('')+'</div>':'')+'</div>'
}
function render(){
 const br=g.bridge,auction=g.phase==='bid',t=g.turn,my=human()&&!g.end&&!g.review
 const info=br?auction?'南先叫 · 双方无局':contract()+' · '+name(g.declarer)+' 坐庄 · 目标 '+(level(g.bid)+6)+' 墩':auction?'叫地主 · 最高 3 分':'底牌'
 const trick=g.trick.map(x=>'<div class="played p'+x.i+'">'+card(x.c)+'</div>').join('')
 $('#table').className=br?'bridge':'land'
 $('#table').innerHTML='<div class="top">'+info+(br&&!auction?'<div>南北 '+g.won[0]+'　东西 '+g.won[1]+'</div>':!br&&!auction?strip(g.kitty):'')+'</div>'+
 seat(1,'west')+seat(br?3:2,'east')+(br?seat(2,'north'):'')+seat(0,'south')+
 '<div class="center">'+(auction?'<div class="auction">'+(g.auction.map(a=>name(a.i)+' '+label(a.b)).slice(-8).join('　')||'等待首叫')+'</div>':br?trick:g.last?'要压过 '+name(g.leader)+' 的'+g.last.type:'自由出牌')+'</div>'
 const owner=my?t:0
 const hand=g.hands[owner]
 const can=br&&!auction?legal(g):[]
 const valid=choices.find(m=>key(m.cards)===key(selected))
 let controls=''
 if(g.end)controls=btn('再来一局','new',false,'primary')
 else if(my){
  if(auction){
   const bids=br?calls(g):[0,1,2,3].filter(x=>!x||x>g.bid)
   controls=br?'<select id="offer" aria-label="叫品">'+bids.map(x=>'<option value="'+x+'">'+label(x)+'</option>').join('')+'</select>'+btn('确认叫牌','bid',false,'primary'):bids.map(x=>btn(label(x),'b'+x,false,x?'primary':'')).join('')
  }else controls=btn('提示','hint')+(br?'':btn('不出','pass',!g.last))+btn('出牌','play',br?!selected.length:!valid,'primary')
 }
 const status=g.end||(g.review?name(t)+' 赢得这墩':my?(auction?'轮到你叫牌':owner===2?'请操作北家手牌':br?'请选择一张牌':valid?valid.type:selected.length?'牌型不符或不够大':'轮到你出牌'):name(t)+' 思考中…')
 const split=innerWidth<=720&&hand.length>Math.floor((innerWidth*.94-20)/28)
 const rows=split?[hand.slice(0,Math.ceil(hand.length/2)),hand.slice(Math.ceil(hand.length/2))]:[hand]
 $('#panel').innerHTML='<div class="bar"><b role="status">'+(message||status)+'</b><div>'+controls+'</div></div>'+rows.map(row=>'<div class="hand" style="--n:'+Math.max(2,row.length)+'">'+row.map(c=>card(c,true,!my||auction||br&&!can.includes(c))).join('')+'</div>').join('')+
 (br&&owner===2?'<small>你的南家手牌　'+g.hands[0].map(fmt).join(' ')+'</small>':'')
 $('#log').innerHTML=g.history.map(x=>'<p>'+x+'</p>').join('')
}
$('#panel').onclick=e=>{
 const a=e.target.closest('button')?.dataset.act
 if(!a)return
 if(a==='new')return start(g.bridge)
 if(!human()||g.review||g.end)return
 message=''
 if(a==='bid')return call(+$('#offer').value)
 if(a[0]==='b')return call(+a.slice(1))
 if(a==='pass'&&g.last)return playDD(null)
 if(a[0]==='c'){
  const c=+a.slice(1)
  selected=selected.includes(c)?selected.filter(x=>x!==c):g.bridge?[c]:selected.concat(c)
 }
 if(a==='hint'){
  if(g.bridge)selected=[bridgeChoice(g)]
  else{
   const m=ddChoice(g,choices);selected=m?.cards||[]
   if(!m)message='建议不出'
  }
 }
 if(a==='play'){
  if(g.bridge&&legal(g).includes(selected[0]))return playBridge(selected[0])
  const m=choices.find(x=>key(x.cards)===key(selected))
  if(m)return playDD({...m,cards:selected})
 }
 render()
}
function reset(br){
 if(g.end||!g.auction.length||confirm('结束当前牌局，重新发牌？'))start(br)
}
$('#dd').onclick=()=>{if(g.bridge)reset(false)}
$('#br').onclick=()=>{if(!g.bridge)reset(true)}
$('#restart').onclick=()=>reset(g.bridge)
$('#help').onclick=()=>{
 $('article').innerHTML=g.bridge?
 '<h2>定约桥牌</h2><p>你坐南，北家是搭档。南先叫，每次叫品都要更高。花色从低到高为 ♣ ♦ ♥ ♠ NT（无将）。可以不叫、加倍或再加倍。叫品后连续三家不叫即确定定约。</p><p>定约方最先叫出最终花色的人坐庄，要拿到 6 加叫牌阶数的墩数。庄家左手方首攻后，明手摊牌。南北做庄时你操作两手，轮到北家时下方自动切换。</p><p>必须跟出首引花色，没有时可出任意牌。有将牌时最大将牌赢，否则首引花色最大者赢。赢家领出下一墩。按双方无局的复式桥牌规则独立计分。</p>':
 '<h2>斗地主</h2><p>你先叫，每人一次，最高分者拿三张底牌并先出，叫 3 分直接成为地主。地主独自对抗两位农民，一方有人出完即获胜。</p><p>点击选牌，再点出牌。大小从 3 到 A、2、小王、大王。跟牌需同型同长度且更大。连续两家不出后可自由出牌。</p><p>支持单张、对子、三张、三带一或一对、顺子、连对、飞机及带单或带对、四带二张或两对。顺子至少五张，连对至少三对，连续牌型不含 2 和王。炸弹压普通牌，双王最大。</p>'
 $('#info').showModal()
}
await login('../terms.json',$('#login'),$('#logout'))
$('#login')?.remove()
$('main').hidden=false
start(location.hash==='#bridge')
let width=innerWidth
addEventListener('resize',()=>{if(width!==innerWidth){width=innerWidth;render()}})
