import "katex/dist/katex.min.css";
import { marked } from "marked";
import purify from "dompurify";
import katex from "katex";
import hl from "highlight.js/lib/core";
import cpp from "highlight.js/lib/languages/cpp";
hl.registerLanguage("cpp", cpp);
export function markdown(s) {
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

export function highlightCpp(text){
  return hl.highlight(text,{language:'cpp',ignoreIllegals:true}).value;
}
export function sectionText(body,index){
  const tokens=marked.lexer(body);
  let count=0,depth=0,section='';
  for(const token of tokens){
    if(token.type==='heading'){
      if(depth && token.depth<=depth)break;
      if(count++===index){depth=token.depth;continue}
    }
    if(depth)section+=token.raw;
  }
  if(!depth)throw Error("Missing heading");
  return section.trim();
}
