import { readFileSync as read, writeFileSync as write } from "node:fs";
import { createHash } from "node:crypto";
const text = (p) => read("dist/" + p, "utf8");
const source = text("index.html");
const js = source.match(/<script[^>]+src="\.\/([^"]+)"[^>]*><\/script>/);
const css = source.match(/<link rel="stylesheet"[^>]+href="\.\/([^"]+)"[^>]*>/);
if (!js || !css) throw Error("Missing bundle");
const page = source
  .replace(css[0], () => "<style>" + text(css[1]) + "</style>")
  .replace(js[0], "")
  .replace(
    "</body>",
    () =>
      '<script type="module">' +
      text(js[1]).replace(/<\/script/gi, "<\\/script") +
      "</script></body>",
  );
// 让浏览器拿到同一版本的 HTML、脚本和样式，避免发布时跨版本加载。
write("dist/index.html", page);
write(
  "dist/ScreenCheck.html",
  page
    .replace(/<head>[\s\S]*?<\/head>/, (head) =>
      head
        .replace(
          /<link[^>]+>|<meta (?:property="og:|name="twitter:)[^>]*>/g,
          "",
        )
        .replace("</head>", '<meta name="robots" content="noindex"></head>'),
    )
    .replace(/<p><a href="[^"]+ScreenCheck.html"[^>]*>[^<]+<\/a><\/p>/, ""),
);
const paths = [
  "./",
  "index.html",
  "ScreenCheck.html",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "share.png",
  "app.webmanifest",
];
const hash = createHash("sha256");
for (const p of paths.slice(1)) hash.update(read("dist/" + p));
write(
  "dist/sw.js",
  "const files=" +
    JSON.stringify(paths) +
    ',version="' +
    hash.digest("hex").slice(0, 16) +
    '";\n' +
    read("sw.js", "utf8"),
);
