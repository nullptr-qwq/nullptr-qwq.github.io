import {login} from "../problems/auth.js";
export async function unlock(validate){
  const gate=document.createElement("dialog");
  gate.style.cssText="width:min(380px,92%);padding:28px;border-radius:18px";
  gate.innerHTML='<h2>OI 手记</h2>';
  document.body.append(gate);
  return validate(await login("./notes.json",gate,document.getElementById("signout")));
}
