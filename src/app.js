import "./style.css";
import { unlock } from "./unlock.js";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github.css";
import { marked } from "marked";
import purify from "dompurify";
import katex from "katex";
import hl from "highlight.js/lib/core";
import cpp from "highlight.js/lib/languages/cpp";
import {
  createIcons,
  House,
  Archive,
  ChevronsDown,
  Moon,
  Search,
  Tags,
} from "lucide";
hl.registerLanguage("cpp", cpp);
const icons = () =>
  createIcons({ icons: { House, Archive, ChevronsDown, Moon, Search, Tags } });
const $ = (s) => document.querySelector(s),
  E = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const types = ["题解", "比赛复盘", "算法专题", "随笔"];
const templates = [
  ["题意简述", "关键观察", "解法与证明", "复杂度", "易错点", "参考代码"],
  ["比赛信息", "时间分配", "逐题复盘", "补题计划"],
  ["适用条件", "核心原理", "正确性证明", "复杂度", "例题与变式"],
];
templates.push([]);
const snippets = [
  [
    "树状数组",
    "维护单点增量与前缀和，下标从 1 开始。",
    "struct BIT {\n    vector<long long> t;\n    BIT(int n): t(n+1) {}\n    void add(int i,long long x){\n        for(; i>0 && i<(int)t.size(); i+=i&-i) t[i]+=x;\n    }\n    long long sum(int i){\n        long long s=0;\n        for(; i>0; i-=i&-i) s+=t[i];\n        return s;\n    }\n};",
  ],
  [
    "并查集",
    "按集合大小合并，配合路径压缩。编号为 0 至 n−1。",
    "struct DSU {\n    vector<int> p;\n    DSU(int n): p(n,-1) {}\n    int find(int x){ return p[x]<0 ? x : p[x]=find(p[x]); }\n    bool merge(int x,int y){\n        x=find(x); y=find(y);\n        if(x==y) return false;\n        if(p[x]>p[y]) swap(x,y);\n        p[x]+=p[y]; p[y]=x; return true;\n    }\n};",
  ],
  [
    "Dijkstra 最短路",
    "邻接表存储 (终点, 权值)，点从 0 编号，边权非负且路径和小于 INF。",
    "using P=pair<long long,int>;\nvector<long long> dijkstra(const vector<vector<pair<int,int>>>& g,int s){\n    const long long INF=1LL<<62;\n    vector<long long> d(g.size(),INF);\n    priority_queue<P,vector<P>,greater<P>> q;\n    q.push({d[s]=0,s});\n    while(!q.empty()){\n        auto [w,u]=q.top(); q.pop();\n        if(w!=d[u]) continue;\n        for(auto [v,c]:g[u]) if(w+c<d[v])\n            q.push({d[v]=w+c,v});\n    }\n    return d;\n}",
  ],
];
const fence = String.fromCharCode(96).repeat(3);
function markdown(s) {
  let math = [];
  let raw = s.replace(
    /```[\s\S]*?```|`[^`\n]+`|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g,
    (m) => (m.startsWith("$") ? "@@OI" + (math.push(m) - 1) + "@@" : m),
  );
  let el = document.createElement("div");
  el.innerHTML = purify.sanitize(marked.parse(raw), {
    ALLOWED_TAGS:
      "p br strong em del a img code pre h1 h2 h3 h4 h5 h6 table thead tbody th tr td ul ol li blockquote hr".split(
        " ",
      ),
    ALLOWED_ATTR: ["href", "class", "src", "alt"],
    ALLOWED_URI_REGEXP: /^https?:/i,
  });
  let walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
    nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (let node of nodes)
    if (!node.parentElement.closest("code,pre") && node.data.includes("@@OI")) {
      let frag = document.createDocumentFragment();
      node.data.split(/@@OI(\d+)@@/g).forEach((v, i) => {
        let m = math[v];
        if (i % 2 && m) {
          let d = m.startsWith("$$") ? 2 : 1,
            x = document.createElement("span");
          x.style.color = "inherit";
          katex.render(m.slice(d, -d), x, {
            throwOnError: false,
            displayMode: d === 2,
            maxSize: 20,
          });
          frag.append(x);
        } else frag.append(v);
      });
      node.replaceWith(frag);
    }
  el.querySelectorAll("pre code").forEach((c) => {
    if (/cpp|c\+\+|cxx/.test(c.className))
      c.innerHTML = hl.highlight(c.textContent, { language: "cpp" }).value;
    c.insertAdjacentHTML("beforebegin", "<button data-copy>复制</button>");
  });
  return el.innerHTML;
}
const key = "nullptr.journal.v1",
  read = () => JSON.parse(localStorage.getItem(key) || "null");
let initial = "",
  published = [],
  data = null,
  v = 0,
  tag = "",
  month = "",
  expanded = false,
  editing = null;
const notes = () => data ?? published,
  q = $("#q"),
  dialog = $("dialog"),
  form = $("form"),
  fields = form.elements;
function save(next) {
  try {
    const originals = new Map(published.map(n => [n.id, n]));
    const drafts = [], stars = [];
    for (const n of next) {
      const original = originals.get(n.id);
      if (!original || JSON.stringify({...n, star:false}) !== JSON.stringify(original))
        drafts.push(n);
      else if (n.star) stars.push(n.id);
      originals.delete(n.id);
    }
    localStorage.setItem(key, JSON.stringify({drafts, stars, hidden:[...originals.keys()]}));
    data = next;
    return true;
  } catch {
    alert("保存失败，请检查浏览器存储空间");
    return false;
  }
}
function count(a) {
  let m = new Map();
  for (let x of a) m.set(x, (m.get(x) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}
function render() {
  const a = [...notes()].sort((x, y) => y.month.localeCompare(x.month)),
    tags = count(a.flatMap((n) => n.tags)),
    cats = count(a.map((n) => n.type));
  const page = location.hash.slice(1).split("/")[0],
    label = decodeURIComponentSafe(location.hash.split("/")[1] || "");
  $("#counts").innerHTML = [
    ["tags", tags.length, "标签"],
    ["categories", cats.length, "分类"],
    ["archives", a.length, "文章"],
  ]
    .map(([r, n, t]) => '<a href="#' + r + '"><b>' + n + "</b>" + t + "</a>")
    .join("");
  $("#desk").hidden = page !== "write";
  q.hidden = page !== "search";
  let s = "",
    list = a;
  if (page === "search")
    list = a.filter((n) =>
      [n.title, n.body, ...n.tags]
        .join(" ")
        .toLowerCase()
        .includes(q.value.trim().toLowerCase()),
    );
  if (page === "stars") list = a.filter((n) => n.star);
  if (page === "write") s = "";
  else if (page === "code")
    s = snippets
      .map(
        ([t, d, c]) =>
          "<details><summary>" +
          t +
          '</summary><div class="body">' +
          markdown(
            d +
              "\n\n" +
              fence +
              "cpp\n#include <bits/stdc++.h>\nusing namespace std;\n" +
              c +
              "\n" +
              fence,
          ) +
          "</div></details>",
      )
      .join("");
  else if (page === "archives") {
    s =
      "<section><h2>文章归档</h2>" +
      count(a.map((n) => n.month))
        .sort((x, y) => y[0].localeCompare(x[0]))
        .map(
          ([m]) =>
            "<h3>" +
            m +
            "</h3>" +
            a
              .filter((n) => n.month === m)
              .map(
                (n) =>
                  '<p><a href="#note/' + n.id + '">' + E(n.title) + "</a></p>",
              )
              .join(""),
        )
        .join("") +
      (a.length ? "" : "暂无文章") +
      "</section>";
  } else {
    if (["tags", "categories"].includes(page)) {
      let isTag = page === "tags";
      s =
        "<section><h2>" +
        (isTag ? "标签" : "分类") +
        "</h2>" +
        (isTag ? tags : cats)
          .map(
            ([t, c]) =>
              '<a class="tag ' +
              (t === label ? "on" : "") +
              '" href="#' +
              page +
              "/" +
              encodeURIComponent(t) +
              '">' +
              E(t) +
              " <sup>" +
              c +
              "</sup></a>",
          )
          .join("") +
        "</section>";
      if (label)
        list = a.filter((n) =>
          isTag ? n.tags.includes(label) : n.type === label,
        );
    }
    s +=
      list
        .map((n) => {
          let excerpt = n.body
            .replace(/```[\s\S]*?```/g, "")
            .replace(/^#+.*$/gm, "")
            .replace(/\s+/g, " ")
            .trim();
          return (
            '<section><h2><a href="#note/' +
            n.id +
            '">' +
            E(n.title) +
            '</a></h2><div class="excerpt">' +
            markdown(excerpt.slice(0, 140)) +
            (excerpt.length > 140 ? "…" : "") +
            '</div><div class="meta">' +
            n.month +
            "　" +
            n.type +
            '<a href="#note/' +
            n.id +
            '">阅读全文 →</a></div></section>'
          );
        })
        .join("") ||
      "<section><h2>" +
        (page === "search"
          ? "没有找到相关文章"
          : page === "stars"
            ? "暂无星标"
            : "暂无文章") +
        "</h2><p>" +
        (a.length ? "" : '<a href="#write">开始写第一篇文章 →</a>') +
        "</p></section>";
  }
  $("#list").innerHTML = s;
  icons();
}
function decodeURIComponentSafe(t) {
  try {
    return decodeURIComponent(t);
  } catch {
    return "";
  }
}
function home() {
  location.hash = "posts";
  route();
}
function route() {
  const [,noteId,section] = location.hash.split("/");
  let n = location.hash.startsWith("#note/") && notes().find(x=>x.id===noteId),
    art = $("article");
  const localNote=n;
  // Section indices refer to the published Markdown, even if a draft has moved headings.
  if (section && /^\d+$/.test(section) && location.hash.startsWith("#note/") &&
      published.some(x=>x.id===noteId && x.body!==localNote?.body))
    n = published.find(x=>x.id===noteId) || n;
  $("#layout").hidden = !!n;
  $("#reader").hidden = !n;
  $("#hero").hidden = !!location.hash && location.hash !== "#posts";
  document.title = (n ? n.title + " | " : "") + "nullptr's Blog";
  if (n) {
    art.innerHTML =
      "<h1>" +
      E(n.title) +
      '</h1><div class="meta">nullptr · ' +
      n.month +
      " · " +
      n.type +
      " · 约 " +
      Math.max(1, Math.ceil(n.body.length / 450)) +
      " 分钟" +
      (n.url
        ? '<a href="' + E(n.url) + '" target="_blank" rel="noopener">原题 ↗</a>'
        : "") +
      '</div><div class="body">' +
      markdown(n.body) +
      '</div><hr><div class="links"><a href="#posts">← 返回首页</a><button id="star">' +
      (n.star ? "取消星标" : "加入星标") +
      '</button><button id="edit">编辑</button></div>';
    $("#edit").onclick = () => edit(n);
    if(n!==localNote){
      $("#edit").hidden=$("#star").hidden=true;
      art.querySelector(".meta").append(" · 正在查看发布版本");
    }
    $("#star").onclick = (e) => {
      if (save(notes().map((x) => (x === n ? { ...n, star: !n.star } : x)))) {
        n = notes().find((x) => x.id === n.id);
        e.target.textContent = n.star ? "取消星标" : "加入星标";
      }
    };
    const sections=art.querySelectorAll(".body :is(h1,h2,h3,h4,h5,h6)");
    for(const [i,ids] of Object.entries(n.related||{})){
      if(!sections[i])continue;
      const bar=document.createElement("div");
      bar.className="related";
      for(const id of ids){
        const a=document.createElement("a");
        a.href="/problems/#"+encodeURIComponent(id);
        a.textContent=id+" · 题库与代码 ↗";
        a.target="_blank";a.rel="noopener";
        bar.append(a);
      }
      sections[i].after(bar);
    }
    if(section && /^\d+$/.test(section))sections[section]?.classList.add("focus-problem");
    let heads = [...art.querySelectorAll(".body h1,.body h2,.body h3")];
    $("#toc").hidden = !heads.length;
    $("#toc").innerHTML =
      "<b>文章目录</b>" +
      heads
        .map(
          (h, i) =>
            '<button data-go="' + i + '">' + E(h.textContent) + "</button>",
        )
        .join("");
    $("#toc").onclick = (e) =>
      heads[e.target.dataset.go]?.scrollIntoView({ behavior: "smooth" });
  } else art.innerHTML = "";
  render();
  document.onscroll();
  window.scrollTo(0, location.hash === "#posts" ? $("#hero").offsetHeight : 0);
  const focused=art.querySelector(".focus-problem");
  if(focused)window.scrollTo(0,focused.getBoundingClientRect().top+window.scrollY-95);
  if (location.hash === "#search") q.focus();
}
document.onscroll = () => {
  $("header").classList.toggle(
    "glass",
    window.scrollY > 50 || $("#hero").hidden,
  );
  let heads = [
      ...document.querySelectorAll(
        "article .body h1,article .body h2,article .body h3",
      ),
    ],
    idx = heads.findLastIndex((h) => h.getBoundingClientRect().top <= 130);
  document
    .querySelectorAll("#toc button")
    .forEach((b, i) => b.classList.toggle("on", i === idx));
};
$("#search").onclick = () => (location.hash = "search");
document.body.classList.toggle("dark", localStorage.dark === "true");
$("#mode").onclick = () =>
  (localStorage.dark = document.body.classList.toggle("dark"));
function edit(n, i = 0) {
  editing = n;
  const d = new Date();
  form.reset();
  fields.title.value = n?.title || "";
  fields.month.value =
    n?.month ||
    d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  fields.url.value = n?.url || "";
  fields.tags.value = n?.tags.join("，") || "";
  fields.kind.value = n?.type || types[i];
  fields.body.value =
    n?.body ??
    templates[i]
      .map(
        (x) =>
          "## " +
          x +
          "\n\n" +
          (x === "参考代码" ? fence + "cpp\n\n" + fence : ""),
      )
      .join("\n");
  $("#del").hidden = !n;
  $("#preview").hidden = true;
  fields.body.hidden = false;
  $("#toggle").textContent = "预览";
  initial = JSON.stringify([...new FormData(form)]);
  dialog.showModal();
  fields.title.focus();
}
fields.title.insertAdjacentHTML(
  "beforebegin",
  '<div class="bar"><select name="kind" aria-label="笔记分类">' +
    types.map((t) => "<option>" + t + "</option>").join("") +
    "</select></div>",
);
function discard() {
  return (
    initial === JSON.stringify([...new FormData(form)]) ||
    confirm("放弃这次未保存的修改？")
  );
}
$("#close").onclick = () => {
  if (discard()) dialog.close();
};
dialog.oncancel = (e) => {
  if (!discard()) e.preventDefault();
};
window.onbeforeunload = (e) => {
  if (dialog.open && initial !== JSON.stringify([...new FormData(form)])) {
    e.preventDefault();
    e.returnValue = "";
  }
};
form.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
    e.preventDefault();
    form.requestSubmit();
  }
};
$("#add").onclick = () => edit(null, 3);
$("#toggle").onclick = () => {
  let p = $("#preview");
  p.hidden = !p.hidden;
  fields.body.hidden = !p.hidden;
  $("#toggle").textContent = p.hidden ? "预览" : "继续编辑";
  if (!p.hidden) p.innerHTML = markdown(fields.body.value);
};
$("#del").onclick = () => {
  if (
    confirm("从本地笔记中删除这篇？") &&
    save(notes().filter((x) => x !== editing))
  ) {
    dialog.close();
    home();
  }
};
form.onsubmit = (e) => {
  e.preventDefault();
  const title = fields.title.value.trim();
  if (!title) return alert("请输入标题");
  const n = {
    id: editing?.id || crypto.randomUUID(),
    title,
    type: fields.kind.value,
    url: fields.url.value,
    month: fields.month.value,
    tags: [
      ...new Set(
        fields.tags.value
          .split(/[,，、]/)
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ],
    body: fields.body.value,
    star: editing?.star || false,
  };
  if (save([n, ...notes().filter((x) => x !== editing)])) {
    dialog.close();
    location.hash = "note/" + n.id;
    route();
  }
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  let d = b.dataset;
  if ("copy" in d) {
    try {
      await navigator.clipboard.writeText(b.nextElementSibling.textContent);
      b.textContent = "已复制";
    } catch {
      b.textContent = "请手动复制";
    }
  }
  if ("start" in d) edit(null, +d.start);
});
q.oninput = render;
document.onkeydown = (e) => {
  if (!data) return;
  if (e.key === "/" && !dialog.open && document.activeElement !== q) {
    e.preventDefault();
    location.hash = "search";
  }
};
$("#backup").onclick = () => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(notes(), null, 2)], { type: "application/json" }),
  );
  a.download = "notes.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
function validate(a) {
  if (
    !Array.isArray(a) ||
    !a.every(
      (n) =>
        typeof n.id === "string" &&
        /^[\w-]+$/.test(n.id) &&
        typeof n.title === "string" &&
        typeof n.body === "string" &&
        types.includes(n.type) &&
        typeof n.month === "string" &&
        /^\d{4}-(0[1-9]|1[012])$/.test(n.month) &&
        typeof n.url === "string" &&
        (!n.url || /^https?:\/\//i.test(n.url)) &&
        typeof n.star === "boolean" &&
        Array.isArray(n.tags) &&
        n.tags.every((t) => typeof t === "string"),
    ) ||
    new Set(a.map((n) => n.id)).size !== a.length
  )
    throw Error();
  return a;
}
$("#restore").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  try {
    const a = validate(JSON.parse(await e.target.files[0].text()));
    if (
      confirm("用备份中的 " + a.length + " 篇笔记替换本机全部内容？") &&
      save(a)
    )
      home();
  } catch {
    alert("备份格式错误");
  }
  e.target.value = "";
};
$("#sync").onclick = () => {
  if (confirm("放弃本机修改并重新加载线上版本？")) {
    localStorage.removeItem(key);
    location.reload();
  }
};
unlock(validate).then(a => {
  published = a;
  const local = read();
  const drafts = Array.isArray(local) ? local : local?.drafts || [];
  const skip = new Set([...drafts.map(n => n.id), ...(local?.hidden || [])]);
  data = drafts.concat(a.filter(n => !skip.has(n.id)).map(n =>
    local?.stars?.includes(n.id) ? {...n, star:true} : n
  ));
  window.onhashchange = route;
  route();
});
