const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const account='admin', lifetime=30*86400000;
function session(action,value){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('oi-login',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('keys');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('keys','readwrite'),store=tx.objectStore('keys');
      const op=action==='save'?store.put(value,account):action==='clear'?store.delete(account):store.get(account);
      tx.oncomplete=()=>resolve(op.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
let activeKey;
export async function loadPrivate(url){
  const r=await fetch(url,{cache:'no-store'});
  if(!r.ok||!activeKey)throw Error('读取失败');
  return read(await r.json(),activeKey);
}
async function read(box,key){
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(box.iv)},key,bytes(box.data));
  activeKey=key;
  return JSON.parse(new TextDecoder().decode(raw));
}
export async function login(url,host,logout){
  const channel=window.BroadcastChannel?new BroadcastChannel('oi-logout'):null;
  if(channel)channel.onmessage=()=>location.reload();
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  logout.onclick=async()=>{
    try{await session('clear')}catch{alert('无法清除登录状态，请清除此网站的浏览器数据。')}
    channel?.postMessage('logout');location.reload();
  };
  const form=document.createElement('form');
  form.className='oi-login';
  form.innerHTML='<label>账号<input name="username" required autocomplete="username" placeholder="请输入账号"></label><label>密码<input type="password" name="password" required autocomplete="current-password" placeholder="请输入密码"></label><label class="remember"><input type="checkbox" checked name="remember">在此设备记住我 30 天</label><button class="gold primary" type="submit">登录</button><p role="status"></p>';
  const fields=form.elements,status=form.querySelector('p'),button=form.querySelector('button');
  let box;
  async function load(){
    if(box)return box;
    const r=await fetch(url,{cache:'no-store'});
    if(!r.ok)throw Error();
    return box=await r.json();
  }
  try{
    const saved=await session('get');
    if(saved?.expires>Date.now()&&saved.salt===(await load()).salt){
      const data=await read(box,saved.key);
      logout.hidden=false;
      return data;
    }
    if(saved)await session('clear');
  }catch{}
  host.append(form);
  if(host.showModal){host.oncancel=e=>e.preventDefault();host.showModal()}
  fields.username.focus({preventScroll:true});
  return new Promise(resolve=>{
    form.onsubmit=async e=>{
      e.preventDefault();
      button.disabled=true;status.textContent='正在登录…';
      try{
        await load();
        const secret=await crypto.subtle.importKey('raw',new TextEncoder().encode(fields.password.value),'PBKDF2',false,['deriveKey']);
        const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:bytes(box.salt)},secret,{name:'AES-GCM',length:256},false,['decrypt']);
        if(fields.username.value.trim()!==account)throw new DOMException('Invalid','OperationError');
        const data=await read(box,key);
        try{
          if(fields.remember.checked)await session('save',{key,salt:box.salt,expires:Date.now()+lifetime});
          else await session('clear');
        }catch{if(fields.remember.checked)alert('浏览器不允许保存登录状态，本次登录仍然有效。')}
        fields.password.value='';
        host.close?.();host.remove();logout.hidden=false;resolve(data);
      }catch(err){
        status.textContent=err.name==='OperationError'?'账号或密码错误，请重试。':'加载失败，请检查网络并重试。';
        fields.password.select();button.disabled=false;
      }
    };
  });
}
