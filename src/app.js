import "./style.css";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github.css";
import { marked } from "marked";
import purify from "dompurify";
import katex from "katex";
import hl from "highlight.js/lib/core";
import cpp from "highlight.js/lib/languages/cpp";
import {
  createIcons,
  Star,
  Search,
  Download,
  Hash,
  CalendarDays,
  PenLine,
  BookOpen,
  Trophy,
  Layers,
  CodeXml,
  NotebookPen,
  FileCode,
  ArrowLeft,
  Tags,
  Library,
  BookMarked,
} from "lucide";
hl.registerLanguage("cpp", cpp);
const icons = () =>
  createIcons({
    icons: {
      Star,
      Search,
      Download,
      Hash,
      CalendarDays,
      PenLine,
      BookOpen,
      Trophy,
      Layers,
      CodeXml,
      NotebookPen,
      FileCode,
      ArrowLeft,
      Tags,
      Library,
      BookMarked,
    },
  });
const $ = (s) => document.querySelector(s),
  E = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  types = ["题解", "比赛复盘", "算法专题"],
  views = ["全部笔记", ...types, "星标复习", "模板库"],
  symbols = [
    "book-open",
    "notebook-pen",
    "trophy",
    "layers",
    "star",
    "code-xml",
  ];
const templates = [
  ["题意简述", "关键观察", "解法与证明", "复杂度", "易错点", "参考代码"],
  ["比赛信息", "时间分配", "逐题复盘", "补题计划"],
  ["适用条件", "核心原理", "正确性证明", "复杂度", "例题与变式"],
];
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
      "p br strong em del a code pre h1 h2 h3 h4 h5 h6 table thead tbody th tr td ul ol li blockquote hr".split(
        " ",
      ),
    ALLOWED_ATTR: ["href", "class"],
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
  data = read(),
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
    localStorage.setItem(key, JSON.stringify(next));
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
function chips(a) {
  return a
    .map(
      ([t, c]) =>
        '<button class="chip ' +
        (tag === t ? "active" : "") +
        '" data-tag="' +
        E(t) +
        '">' +
        E(t) +
        (c ? " <i>" + c + "</i>" : "") +
        "</button>",
    )
    .join("");
}
function render() {
  let a = notes(),
    tags = count(a.flatMap((n) => n.tags)),
    months = count(a.map((n) => n.month)).sort((a, b) =>
      b[0].localeCompare(a[0]),
    );
  $("#stats").innerHTML =
    "<b>" +
    a.length +
    "</b> 篇笔记 <em></em><b>" +
    tags.length +
    "</b> 个标签 <em></em><b>" +
    a.filter((n) => n.star).length +
    "</b> 篇星标";
  $("#nav").innerHTML = views
    .map(
      (x, i) =>
        '<button data-v="' +
        i +
        '" class="' +
        (i === v ? "active" : "") +
        '">' +
        icon(symbols[i]) +
        x +
        "</button>",
    )
    .join("");
  $("#months").innerHTML =
    months
      .map(
        ([m, c]) =>
          '<button class="' +
          (m === month ? "active" : "") +
          '" data-month="' +
          m +
          '">' +
          m.replace("-", " 年 ") +
          " 月<b>" +
          c +
          "</b></button>",
      )
      .join("") || "<p>写下第一篇笔记后，按月份自动归档。</p>";
  $("#tags").innerHTML =
    chips(tags.slice(0, expanded ? undefined : 12)) +
      (tags.length > 12
        ? '<button id="expand">' +
          (expanded ? "收起" : "展开全部") +
          "</button>"
        : "") || "<p>为笔记添加标签，在这里按算法查找。</p>";
  $("#heading").textContent = tag || month || views[v];
  const query = q.value.trim().toLowerCase();
  let list = a
    .filter(
      (n) =>
        (!v || (v === 4 ? n.star : n.type === views[v])) &&
        (!month || n.month === month) &&
        (!tag || n.tags.includes(tag)) &&
        [n.title, n.body, ...n.tags].join(" ").toLowerCase().includes(query),
    )
    .sort((x, y) => y.month.localeCompare(x.month));
  let start =
    !v && !tag && !month && !query
      ? '<div class="start">' +
        types
          .map(
            (x, i) =>
              '<button data-start="' +
              i +
              '"><span>↗</span>' +
              icon(symbols[i + 1]) +
              "<b>写" +
              x +
              "</b><p>" +
              ["思路、证明与代码", "时间线与补题计划", "原理、例题与变式"][i] +
              "</p></button>",
          )
          .join("") +
        "</div>"
      : "";
  $("#list").innerHTML =
    start +
    (v === 5
      ? snippets
          .map(([t, d, c]) => [t, d, c])
          .filter((x) => x.join(" ").toLowerCase().includes(query))
          .map(
            ([t, d, c]) =>
              '<details class="entry"><summary>' +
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
          .join("")
      : list
          .map(
            (n) =>
              '<div class="entry"><div class="meta"><strong>' +
              n.type +
              "</strong>" +
              n.month +
              '</div><a href="#note/' +
              n.id +
              '">' +
              E(n.title) +
              '</a><button aria-label="切换星标" data-star="' +
              n.id +
              '" class="star ' +
              (n.star ? "marked" : "") +
              '">' +
              icon("star") +
              "</button>" +
              chips(n.tags.map((t) => [t])) +
              "</div>",
          )
          .join(""));
  if (!$("#list").innerHTML || (!list.length && v !== 5))
    $("#list").innerHTML +=
      '<div class="empty">' +
      icon("book-marked") +
      (start
        ? "<b>手记的第一页，留给你。</b>选择上方模板，开始记录。"
        : v === 4 && !query
          ? "<b>还没有星标笔记</b>点击笔记右上角的星星，加入复习列表。"
          : '<b>没有找到笔记</b><button data-v="0">查看全部</button>') +
      "</div>";
  icons();
}
function route() {
  let n = notes().find((x) => "#note/" + x.id === location.hash),
    art = $("article");
  $("#layout").hidden = $("#hero").hidden = !!n;
  art.hidden = !n;
  if (n) {
    art.innerHTML =
      '<div class="line"><button id="back">← 返回列表</button>' +
      n.type +
      " · " +
      n.month +
      (n.url
        ? '<a target="_blank" rel="noopener noreferrer" href="' +
          E(n.url) +
          '">原题 ↗</a>'
        : "") +
      '<button id="edit">编辑笔记</button></div><h1>' +
      E(n.title) +
      "</h1>" +
      chips(n.tags.map((t) => [t])) +
      '<div class="body">' +
      markdown(n.body) +
      "</div>";
    $("#edit").onclick = () => edit(n);
    $("#back").onclick = () => (location.hash = "");
  }
  render();
  window.scrollTo(0, 0);
}
function home() {
  if (location.hash) location.hash = "";
  else render();
}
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
$("#add").onclick = () => edit(null, v > 0 && v < 4 ? v - 1 : 0);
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
  if ("star" in d) {
    save(notes().map((n) => (n.id === d.star ? { ...n, star: !n.star } : n)));
    render();
  }
  if (b.id === "expand") {
    expanded = !expanded;
    render();
  }
  if ("v" in d || d.tag || d.month) {
    v = Number(d.v || 0);
    tag = d.tag === tag ? "" : d.tag || "";
    month = d.month === month ? "" : d.month || "";
    q.value = "";
    home();
  }
});
document
  .querySelectorAll("aside h3")
  .forEach((h) => (h.onclick = () => h.parentNode.classList.toggle("open")));
q.oninput = render;
document.onkeydown = (e) => {
  if (
    e.key === "/" &&
    !dialog.open &&
    !$("#layout").hidden &&
    document.activeElement !== q
  ) {
    e.preventDefault();
    q.focus();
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
$("#restore").insertAdjacentHTML(
  "beforebegin",
  "<section><h3>" +
    icon("library") +
    '写作与发布</h3><div><p>编辑仅存本机。点击顶部下载按钮导出全部笔记，检查后由仓库所有者<a href="https://github.com/nullptr-qwq/nullptr-qwq.github.io/upload/master" target="_blank" rel="noopener">上传 notes.json</a> 到仓库根目录，提交后公开。</p><button id="sync">恢复线上版本</button></div></section>',
);
$("#sync").onclick = () => {
  if (confirm("放弃本机修改并重新加载线上版本？")) {
    localStorage.removeItem(key);
    location.reload();
  }
};
window.onhashchange = route;
fetch("./notes.json", { cache: "no-store" })
  .then((r) => r.json())
  .then((a) => (published = validate(a)))
  .catch(() =>
    $("#hero").insertAdjacentHTML(
      "afterend",
      "<p>线上笔记加载失败，请刷新重试。</p>",
    ),
  )
  .finally(route);
