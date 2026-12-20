const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
let legacy = true;
const server = require("node:http").createServer((req, res) => {
  if (legacy && req.url === "/sw.js") {
    res.writeHead(200, { "Content-Type": "text/javascript" });
    return res.end(`self.oninstall=e=>e.waitUntil(caches.open('screencheck:'+self.registration.scope+'|old').then(c=>c.put('./',new Response('<script type="module" src="./assets/index-aA6j-z-P.js"></script>',{headers:{'Content-Type':'text/html'}}))))
    self.onactivate=e=>e.waitUntil(clients.claim())
    self.onfetch=e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))`);
  }
  if (legacy && req.url === "/assets/index-aA6j-z-P.js") {
    res.writeHead(200, { "Content-Type": "text/html" });
    return res.end("<html></html>");
  }
  const name =
    req.url === "/preview.html"
      ? "index.html"
      : req.url.slice(1) || "index.html";
  if (
    name.includes("..") ||
    !/^[a-zA-Z0-9_./-]+$/.test(name) ||
    !fs.existsSync("dist/" + name)
  )
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    {
      js: "text/javascript",
      css: "text/css",
      html: "text/html;charset=utf-8",
      svg: "image/svg+xml",
      webmanifest: "application/manifest+json",
      png: "image/png",
    }[name.split(".").pop()],
  );
  res.end(fs.readFileSync("dist/" + name));
});
async function run() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const ctx = await browser.newContext(),
      a = await ctx.newPage(),
      b = await ctx.newPage();
    const errs = [];
    for (const p of [a, b]) p.on("pageerror", (e) => errs.push(e.message));
    a.setDefaultTimeout(3500);
    b.setDefaultTimeout(3500);
    if (process.env.ICONS) {
      await a.setContent(
        '<body style="margin:0;background:#111;color:white;font: bold 82px sans-serif">' +
          fs.readFileSync("public/icon.svg", "utf8") +
          '<div style="position:absolute;top:195px;left:390px">ScreenCheck<br><span style="font:48px sans-serif">屏幕检测与多屏对照</span></div>',
      );
      for (let size of [192, 512]) {
        await a
          .locator("svg")
          .evaluate((e, s) => (e.style.width = s + "px"), size);
        await a
          .locator("svg")
          .screenshot({ path: "public/icon-" + size + ".png" });
      }
      await a
        .locator("svg")
        .evaluate((e) => (e.style = "width:300px;margin:165px 50px"));
      await a.screenshot({
        clip: { x: 0, y: 0, width: 1200, height: 630 },
        path: "public/share.png",
      });
    }
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const old = await browser.newContext({
      viewport: { width: 440, height: 956 },
      deviceScaleFactor: 2,
      isMobile: true,
    });
    const phone = await old.newPage();
    phone.setDefaultTimeout(6000);
    await phone.goto(url);
    await phone.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await phone.waitForFunction(() => navigator.serviceWorker.controller);
    const bad = phone.waitForResponse((r) =>
      r.url().endsWith("index-aA6j-z-P.js"),
    );
    await phone.reload();
    assert.match((await bad).headers()["content-type"], /text\/html/);
    assert.equal(await phone.locator("article").count(), 0);
    legacy = false;
    await phone.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const changed = new Promise((resolve) =>
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => resolve(true),
          { once: true },
        ),
      );
      await registration.update();
      await changed;
    });
    await phone.reload();
    await phone.waitForSelector("article");
    assert.equal(await phone.locator("script[src]").count(), 0);
    await old.setOffline(true);
    await phone.reload();
    await phone.click("#next");
    await phone.waitForSelector("pre");
    await old.close();
    console.log("PASS: stale HTML recovery and offline reload");
    await a.goto(url);
    await a.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await b.goto(url + "preview.html");
    await a.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("2"),
    );
    if (process.env.SHOTS)
      await a.screenshot({ path: path.join(process.env.SHOTS, "wide.png") });
    const checkBars = async () =>
      assert(
        await a.evaluate(() => {
          const bg = getComputedStyle(
            document.querySelector(".shell"),
          ).backgroundColor;
          return ["header", "footer"].every((sel) => {
            const st = getComputedStyle(document.querySelector(sel));
            return (
              st.backgroundColor === bg &&
              st.borderBottomWidth === "0px" &&
              st.borderTopWidth === "0px" &&
              st.boxShadow === "none"
            );
          });
        }),
      );
    await checkBars();
    await a.click("#lang");
    await b.getByText("Text clarity", { exact: true }).waitFor();
    assert.equal(
      await a
        .locator("#prev")
        .evaluate((e) => getComputedStyle(e).borderTopColor),
      "rgb(207, 207, 207)",
    );
    assert.equal(
      await a
        .locator("#lang")
        .evaluate((e) => getComputedStyle(e).borderTopColor),
      "rgba(0, 0, 0, 0)",
    );
    assert.equal(
      await a
        .locator("#fs")
        .evaluate((el) => getComputedStyle(el).borderTopColor),
      "rgba(0, 0, 0, 0)",
    );
    assert(
      await a.locator("#dims").evaluate((el) => {
        const style = getComputedStyle(el);
        return (
          style.paddingLeft === style.paddingRight &&
          parseFloat(style.paddingLeft) >= 8
        );
      }),
    );
    await a.click("#dims");
    await a.locator("dialog[open]").waitFor();
    assert.equal(
      await a
        .locator("dialog")
        .evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor),
      "rgba(0, 0, 0, 0.5)",
    );
    assert.deepEqual(
      await a.evaluate(() =>
        ["#prev", "#next", "#fs", "#fs kbd"].map(
          (sel) => document.querySelector(sel).offsetHeight,
        ),
      ),
      [36, 36, 36, 18],
    );
    assert.equal(
      await a
        .locator("dialog")
        .evaluate((el) => getComputedStyle(el, "::backdrop").backdropFilter),
      "blur(3px)",
    );
    await a.keyboard.press("Escape");
    await a.click("#status");
    await a.setViewportSize({ width: 320, height: 720 });
    if (process.env.SHOTS)
      await a.screenshot({ path: path.join(process.env.SHOTS, "web320.png") });
    await a.setViewportSize({ width: 390, height: 510 });
    await a.waitForFunction(
      () =>
        getComputedStyle(document.querySelector("footer")).boxShadow !== "none",
    );
    if (process.env.SHOTS)
      await a.screenshot({ path: path.join(process.env.SHOTS, "overlap.png") });
    await a.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await a.waitForFunction(
      () =>
        getComputedStyle(document.querySelector("footer")).boxShadow === "none",
    );
    await checkBars();
    await a.evaluate(() => window.scrollTo(0, 0));
    await a.setViewportSize({ width: 1280, height: 720 });
    const headingTop = await a
      .locator("h1")
      .evaluate((el) => el.getBoundingClientRect().top);
    await a.click("#next");
    await a.waitForSelector("pre");
    assert.equal(
      await a.locator("h1").evaluate((el) => el.getBoundingClientRect().top),
      headingTop,
    );

    await checkBars();
    assert.equal(await b.locator("article").count(), 5);
    await a.click("#status");
    await b.waitForSelector("pre");
    await a.click("#lang");
    await b.getByText("深色代码", { exact: true }).waitFor();
    await b.waitForSelector("pre");
    await b.keyboard.press("ArrowRight");
    await a.waitForSelector("section svg");
    await ctx.setOffline(true);
    await b.reload();
    await b.waitForSelector("section svg");
    await a.reload();
    await a.waitForSelector("section svg");
    await a.bringToFront();
    await a.click("#fs");
    await a.waitForFunction(() => !!document.fullscreenElement);
    await a.click("#fs");
    const down = a.waitForEvent("download");
    await a.click("#save");
    const dl = await down;
    const file = path.join(
      require("node:os").tmpdir(),
      "ScreenCheck-" + process.pid + ".html",
    );
    await dl.saveAs(file);
    try {
      await b.goto(pathToFileURL(file).href);
      await b.setViewportSize({ width: 390, height: 844 });
      await b.waitForSelector("article");
      if (process.env.SHOTS)
        await b.screenshot({
          path: path.join(process.env.SHOTS, "mobile.png"),
        });
      for (let i = 0; i < 14; i++) {
        if (i < 7)
          await b
            .locator("nav button")
            .nth(i)
            .and(b.locator("[aria-pressed=true]"))
            .waitFor();
        else {
          const c = [
            "255, 255, 255",
            "128, 128, 128",
            "32, 32, 32",
            "0, 0, 0",
            "255, 0, 0",
            "0, 255, 0",
            "0, 0, 255",
          ][i - 7];
          await b.waitForFunction(
            (c) =>
              getComputedStyle(
                document.querySelector(".conceal") || document.body,
              ).backgroundColor ===
              "rgb(" + c + ")",
            c,
          );
        }
        if (i === 6) {
          await b.locator(".track div").first().waitFor();
          assert(
            parseFloat(
              await b
                .locator(".track div")
                .first()
                .evaluate((el) => getComputedStyle(el).animationDuration),
            ) > 0,
          );
          await b.keyboard.press("Space");
          await b.waitForFunction(
            () =>
              getComputedStyle(document.querySelector(".track div"))
                .animationPlayState === "paused",
          );
          await b.keyboard.press("Space");
          await b.waitForFunction(
            () =>
              getComputedStyle(document.querySelector(".track div"))
                .animationPlayState === "running",
          );
        }
        assert(
          await b.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (i >= 7) {
          await b.mouse.click(130, 440);
          await b.waitForSelector("nav");
          for (const sel of ["header", "footer"]) {
            assert.equal(
              await b
                .locator(sel)
                .evaluate((e) => getComputedStyle(e).backgroundColor),
              "rgba(0, 0, 0, 0)",
            );
          }
          assert.equal(
            await b
              .locator("nav")
              .evaluate((e) => getComputedStyle(e).backgroundColor),
            i === 7 ? "rgb(255, 255, 255)" : "rgb(19, 19, 19)",
          );
          if (process.env.SHOTS)
            await b.screenshot({
              path: path.join(process.env.SHOTS, "solid" + i + ".png"),
            });
          for (const sel of [
            "header .bar > div:first-child",
            "header .ml-auto",
            "#dims",
            ".controls",
          ]) {
            assert(
              await b.locator(sel).evaluate((el) => {
                const style = getComputedStyle(el);
                return (
                  style.backgroundColor === "rgba(0, 0, 0, 0)" &&
                  style.boxShadow === "none" &&
                  style.borderTopWidth === "0px"
                );
              }),
            );
          }
          const bg = await b
            .locator(".shell")
            .evaluate((el) => getComputedStyle(el).backgroundColor);
          assert(
            await b.locator("#dims").evaluate((el) => {
              const style = getComputedStyle(el);
              return (
                style.paddingLeft === style.paddingRight &&
                parseFloat(style.paddingLeft) >= 8
              );
            }),
          );
          await b.click("#dims");
          await b.locator("dialog[open]").waitFor();
          assert.equal(
            await b
              .locator("dialog")
              .evaluate(
                (el) => getComputedStyle(el, "::backdrop").backgroundColor,
              ),
            "rgb(22, 22, 22)",
          );
          await b.keyboard.press("Escape");
          await b.locator("dialog").waitFor({ state: "hidden" });
          assert.equal(
            await b
              .locator(".shell")
              .evaluate((el) => getComputedStyle(el).backgroundColor),
            bg,
          );
          await b.mouse.click(130, 440);
        }
        await b.keyboard.press("ArrowRight");
      }
      assert.deepEqual(errs, []);
      await b.waitForSelector("article");
      for (const lang of ["zh-CN", "en"]) {
        if ((await b.locator("html").getAttribute("lang")) !== lang)
          await b.click("#lang");
        await b.waitForSelector('html[lang="' + lang + '"]');
        for (const width of [320, 375, 390, 430, 600]) {
          await b.setViewportSize({ width, height: 800 });
          const rects = await b
            .locator(".modes button")
            .evaluateAll((btns) =>
              btns.map((btn) => btn.getBoundingClientRect().toJSON()),
            );
          assert.equal(rects.length, 7);
          assert(rects[4].top >= rects[0].bottom);
          assert(Math.abs(rects[0].left - rects[4].left) < 0.1);
          assert(Math.abs(rects[3].right - rects[6].right) < 0.1);
          for (const row of [rects.slice(0, 4), rects.slice(4)]) {
            for (const r of row) {
              assert(Math.abs(r.width - row[0].width) < 0.1);
              assert.equal(r.top, row[0].top);
            }
          }
          if (process.env.SHOTS && width === 390)
            await b.locator("nav").screenshot({
              path: path.join(process.env.SHOTS, lang + "-nav.png"),
            });
        }
      }

      await b.waitForSelector("h1");
      for (const width of [320, 390, 768, 1024, 1280]) {
        await b.setViewportSize({ width, height: 800 });
        assert(
          await b.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (process.env.SHOTS)
          await b.screenshot({
            path: path.join(process.env.SHOTS, width + ".png"),
          });
      }
      await b.keyboard.press("?");
      await b.waitForSelector("dialog[open]");
      await b.keyboard.press("Escape");
      await b.click("#prev");
      await b.waitForSelector(".conceal");
      await b.keyboard.press("Escape");
      await b.waitForSelector("article");
      assert.deepEqual(errs, []);
      console.log("PASS");
    } finally {
      fs.unlinkSync(file);
    }
  } finally {
    await browser.close();
  }
}
server.listen(0, "127.0.0.1", () =>
  run()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => server.close()),
);
