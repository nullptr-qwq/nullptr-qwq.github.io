const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function decrypt(box, password) {
  const secret = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    {name:"PBKDF2", hash:"SHA-256", iterations:600000, salt:bytes(box.salt)},
    secret, {name:"AES-GCM", length:256}, false, ["decrypt"]
  );
  const raw = await crypto.subtle.decrypt(
    {name:"AES-GCM", iv:bytes(box.iv)}, key, bytes(box.data)
  );
  return JSON.parse(new TextDecoder().decode(raw));
}

export function unlock(validate) {
  const gate = document.createElement("dialog");
  gate.style.cssText = "width:min(360px,90%);padding:26px;border-radius:16px";
  gate.innerHTML = '<form><h2>OI 手记</h2><label>访问密码<input type="password" required autofocus autocomplete="current-password"></label><button type="submit">解锁</button><p role="status"></p></form>';
  document.body.append(gate);
  gate.oncancel = e => e.preventDefault();
  gate.showModal();
  const input = gate.querySelector("input"), status = gate.querySelector("p"),
    button = gate.querySelector("button");
  input.style.width = "100%";
  button.className = "gold";
  let box;
  return new Promise(resolve => {
    gate.onsubmit = async e => {
      e.preventDefault();
      button.disabled = true;
      status.textContent = "正在解锁…";
      try {
        if (!box) {
          const r = await fetch("./notes.json", {cache:"no-store"});
          if (!r.ok) throw Error();
          box = await r.json();
        }
        const notes = validate(await decrypt(box, input.value));
        input.value = "";
        gate.close();
        gate.remove();
        resolve(notes);
      } catch {
        status.textContent = !crypto.subtle ? "请使用 HTTPS 或 localhost 打开。" :
          box ? "密码错误或笔记损坏，请重试。" : "读取失败，请重试。";
        button.disabled = false;
        input.select();
      }
    };
  });
}
