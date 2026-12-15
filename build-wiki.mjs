import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const download = join(root, "..", "download_slides", "downloads");
const e = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const set = (path, body) => writeFileSync(path, body, "utf8");
const css = `
*{box-sizing:border-box;scrollbar-width:none}*::-webkit-scrollbar{display:none;width:0;height:0}
html{scroll-behavior:smooth}body{font:17px/1.8 system-ui,sans-serif;color:#232340;margin:0 auto;max-width:1210px;padding:0 4%}
main{display:grid;grid-template-columns:278px minmax(0,1fr);gap:6%}
aside{position:sticky;top:0;align-self:start;max-height:100dvh;overflow:auto;padding:28px 10px 24px 0}
a{color:var(--ink);text-decoration:none}a:hover{text-decoration:underline}
nav a{display:block;color:#514e68;line-height:1.45;font-size:14px;padding:9px 4px}
nav a:focus,nav a:hover{color:var(--ink)}
aside b{color:var(--ink);font-size:19px}input{width:100%;font:inherit;font-size:15px;background:#f3f4f9;border:0;border-radius:12px;padding:10px 14px;margin:14px 0}
header{background:var(--wash);padding:34px;border-radius:24px;margin:32px 0}
h1,h2,h3{line-height:1.3;letter-spacing:-.03em}h1{font-size:clamp(30px,4vw,44px);margin:10px 0}h2{font-size:30px}h3{font-size:21px;margin:30px 0 10px}p{margin:12px 0}article{margin-bottom:70px;scroll-margin-top:30px}small{color:#62627b;font-size:14px}
details{margin:10px 0;background:#f7f7fb;padding:16px 20px;border-radius:14px}summary{cursor:pointer;color:var(--ink);font-weight:600}summary::marker{color:var(--ink)}:focus-visible{outline:3px solid var(--ink)}
footer{margin:24px 0;font-size:14px}section{min-width:0}
@media(max-width:800px){main{display:block}aside{position:static;max-height:260px}body{font-size:16px}header{padding:20px}h2{font-size:26px}}
@media print{aside,footer{display:none}main{display:block}article{break-before:page}details{break-inside:avoid}h3{break-after:avoid}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;
const dataLessons = JSON.parse(
  readFileSync(join(root, "data", "level2.json"), "utf8"),
);
for (const t of [1, 2, 4, "p1", "p2"]) {
  const level = typeof t === "string";
  const phase = level ? Number(t[1]) : 2;
  const label = level ? "Level 2 · Phase " + phase : "Track " + t;
  const filename = level
    ? "Level-2-Phase-" + phase + "-Wiki.html"
    : "Track-" + t + "-Wiki.html";
  const name = level
    ? phase === 1
      ? "Nền tảng gán nhãn dữ liệu"
      : "Thu thập và kiểm định dữ liệu"
    : t === 4
      ? "AI cho robot và hệ tự hành"
      : t === 1
        ? "Quản lý sản phẩm AI"
        : "Hạ tầng và vận hành AI";
  const read = (f) =>
    JSON.parse(readFileSync(join(root, "data", "t" + t, f + ".json"), "utf8"));
  const wiki = level
      ? dataLessons.filter((w) => (phase === 1 ? w.day <= 15 : w.day > 15))
      : read("wiki"),
    bank = level ? wiki.flatMap((w) => w.bank) : read("bank");
  const folder = join(root, "data/wiki", level ? "level2" : "t" + t);
  mkdirSync(folder, { recursive: true });
  const directory = level
    ? "Slide-TrackData"
    : t === 4
      ? "Track 4"
      : "track" + t;
  const src = join(download, directory);
  const files = existsSync(src)
    ? readdirSync(src, { recursive: true })
        .filter((f) => f.toLowerCase().endsWith(".pdf"))
        .sort()
    : [];
  const nav = wiki
    .map((w) => `<a href="#d${w.day}">${w.day} · ${e(w.title)}</a>`)
    .join("");
  let count = 0;
  const chapters = wiki
    .map(({ day, title, pages, parts, quiz, answer, rule }) => {
      const problems = bank.filter((q) => q.day === day && q.hint);
      const lesson = parts
        .map(
          ([heading, body], i) =>
            `<h3>${day}.${i + 1} · ${e(heading)}</h3><p>${e(body)}</p>`,
        )
        .join("\n");
      const practice =
        "<h3>Tự kiểm và vận dụng</h3>" +
        (level
          ? `<p><b>Mẹo làm bài</b> · ${e(rule)}</p><details><summary>${e(quiz)}</summary><p>${e(answer)}</p></details>`
          : "") +
        problems
          .map(
            (q) =>
              `<p><strong>${e(q.q)}</strong></p><details><summary>Gợi ý</summary><p>${e(q.hint)}</p></details><details><summary>Lời giải tham khảo</summary><p>${e(q.ex)}</p><ul>${q.criteria.map((c) => "<li>" + e(c) + "</li>").join("")}</ul></details>`,
          )
          .join("");
      const body =
        `<small>${label} · Bài ${day} · Trang tham chiếu ${e(pages)}</small>` +
        lesson +
        practice;
      set(join(folder, day + ".html"), body);
      count += body.length;
      const links = files
        .filter((f) =>
          level
            ? Number(f.match(/^Day(\d+)_/i)?.[1]) === day
            : t === 4
              ? Number(f.match(/^Day (\d+)/i)?.[1]) === day
              : Number(f.split(/[\\/]/).at(-1).match(/\d+/)?.[0]) === day,
        )
        .map(
          (f, i) =>
            `<a href="${encodeURIComponent(directory)}/${f.split(/[\\/]/).map(encodeURIComponent).join("/")}">Slide ${String.fromCharCode(65 + i)}</a>`,
        )
        .join(" · ");
      return `<article id="d${day}"><h2>${day} · ${e(title)}</h2>${body}<footer>${links}　<a href="#top">Về mục lục ↑</a></footer></article>`;
    })
    .join("\n");
  const html = `<!doctype html><html lang="vi" id="top"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${label} · ${name}</title><style>:root{--ink:${t === 1 ? "#6341c8" : "#17686a"};--wash:${t === 1 ? "#f0edff" : "#e4f5f2"}}${css}</style>
 <main><aside><b>Last Effort / ${label}</b><input type="search" aria-label="Tìm trong bài" placeholder="Tìm trong ${wiki.length} bài…"><nav>${nav}</nav><small id="status" role="status"></small></aside>
 <section><header><small>${level ? "LEVEL 2 · TRACK DATA　/　PHASE " + phase : "PHASE 2　/　TRACK " + t}</small><h1>${name}</h1><p>${wiki.length} bài giảng · ${bank.filter((q) => q.hint).length} bài tự kiểm</p><small>Tìm theo thuật ngữ trong toàn văn hoặc chọn một bài từ mục lục. Thử giải trước khi mở gợi ý. Các ví dụ tính toán dùng số liệu minh họa. Số trang theo thứ tự trong tệp PDF.${level ? " Số bài theo Day của slide gốc. Chưa có tài liệu bài " + (phase === 1 ? "15" : "20, 25, 26") + "." : ""}</small></header>
 ${chapters}<small>Last Effort · Phát triển bởi <a href="https://hoangvu.id.vn/" target="_blank" rel="noopener noreferrer">Hoàng Vũ ↗</a></small></section></main><script>
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replaceAll('đ','d')
 const entries=[...document.querySelectorAll('article')].map((a,i)=>[a,document.querySelectorAll('nav a')[i],norm(a.textContent)])
 document.querySelector('input').oninput=ev=>{let n=0;for(const [a,b,s] of entries){a.hidden=b.hidden=!s.includes(norm(ev.target.value.trim()));if(!a.hidden)n++}document.querySelector('#status').textContent=n+' bài phù hợp'}
 let closed=[];window.onbeforeprint=()=>{closed=Array.from(document.querySelectorAll('details:not([open])'));closed.forEach(el=>el.open=true)};window.onafterprint=()=>closed.forEach(el=>el.open=false)
 </script></html>`;
  set(
    join(root, "data/wiki", filename),
    html.replace(
      /<footer>.*?<\/footer>/g,
      '<footer><a href="#top">Về mục lục ↑</a></footer>',
    ),
  );
  if (existsSync(src)) set(join(download, filename), html);
  console.log(
    "Track",
    t,
    "chapters",
    wiki.length,
    "characters",
    count,
    "linked slides",
    html.match(/href="(?:track|Slide-TrackData)/gi)?.length,
  );
}
