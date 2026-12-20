import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Monitor,
  MonitorCheck,
  ArrowLeft,
  ArrowRight,
  Maximize,
  Minimize,
  Languages,
  Download,
  CircleHelp,
  X,
  Info,
  Type,
  CodeXml,
  ChartCandlestick,
  ScanLine,
  Contrast,
  Blend,
  FastForward,
  Pause,
  Play,
  Link2,
  Link2Off,
} from "lucide-react";
import { Scene, tips, titles, names, colors } from "./scenes";
import "./style.css";
const local = location.protocol === "file:";
const icons = [
  Type,
  CodeXml,
  ChartCandlestick,
  ScanLine,
  Contrast,
  Blend,
  FastForward,
];
const uid = crypto.randomUUID?.() ?? Math.random().toString(36);
const scope =
  "screencheck:" + location.pathname.replace(/(?:index|preview)[.]html$/, "");
const canSync = !local && typeof BroadcastChannel !== "undefined";
function language() {
  try {
    return localStorage.getItem("screencheck.lang") === "en";
  } catch {
    return false;
  }
}
function App() {
  const [en, setEn] = useState(language),
    [i, index] = useState(0),
    [visible, show] = useState(true),
    [paused, pause] = useState(false),
    [full, setFull] = useState(false),
    [sync, toggle] = useState(canSync),
    [count, setCount] = useState(1),
    [help, guide] = useState(true),
    [hz, setHz] = useState(0),
    [error, warn] = useState("");
  const footer = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    bus = useRef<BroadcastChannel | null>(null),
    state = useRef({ i: 0, en, v: 0, author: "" });
  const [screenSize, resize] = useState(() => metrics());
  function metrics() {
    return {
      size: screen.width + " × " + screen.height,
      dpr: devicePixelRatio,
      view: innerWidth + " × " + innerHeight,
    };
  }
  const t = (a: string, b: string) => (en ? b : a),
    l = Number(en),
    solid = i >= 7,
    hidden = solid && !visible;
  useEffect(() => {
    const bar = footer.current;
    if (!bar) return;
    const content = bar.previousElementSibling;
    if (!content) return;
    // 只计算可见内容，忽略主区域底部留白。纯色模式使用独立滚动容器。
    const scroller = solid ? bar.parentElement! : window;
    const update = () => {
      const last = content.matches("main") ? content.lastElementChild : content;
      bar.toggleAttribute(
        "data-overlap",
        !!last &&
          last.getBoundingClientRect().bottom >
            bar.getBoundingClientRect().top + 0.5,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    observer.observe(content);
    observer.observe(bar.parentElement!);
    scroller.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", update);
    };
  }, [hidden, solid, i, en]);
  function apply(d: typeof state.current) {
    state.current = d;
    index(d.i);
    setEn(d.en);
    show(d.i < 7);
    pause(false);
    window.scrollTo(0, 0);
    try {
      localStorage.setItem("screencheck.lang", d.en ? "en" : "zh");
    } catch {}
  }
  function go(n: number, english = en) {
    apply({
      i: (n + 14) % 14,
      en: english,
      v: state.current.v + 1,
      author: uid,
    });
    bus.current?.postMessage({ id: uid, state: state.current });
  }
  useEffect(() => {
    if (!sync) {
      setCount(1);
      return;
    }
    const ch = new BroadcastChannel(scope);
    bus.current = ch;
    const peers = new Map<string, number>();
    const send = (kind: string) =>
      ch.postMessage({ kind, id: uid, state: state.current });
    ch.onmessage = ({ data }) => {
      const { kind, id, state: d } = data;
      if (kind === "bye") peers.delete(id);
      else {
        peers.set(id, Date.now());
        if (kind === "hello") send("state");
        const old = state.current;
        if (
          d &&
          (d.v > old.v || (d.v === old.v && d.author > old.author)) &&
          Number.isInteger(d.i) &&
          d.i >= 0 &&
          d.i < 14
        )
          apply(d);
      }
      setCount(peers.size + 1);
    };
    send("hello");
    const timer = setInterval(() => {
      for (const [id, at] of peers)
        if (Date.now() - at > 12000) peers.delete(id);
      setCount(peers.size + 1);
      send("alive");
    }, 3000);
    const bye = () => send("bye");
    addEventListener("pagehide", bye);
    return () => {
      clearInterval(timer);
      removeEventListener("pagehide", bye);
      bye();
      ch.close();
      bus.current = null;
    };
  }, [sync]);
  useEffect(() => {
    const change = () => {
      resize(metrics());
      setFull(!!document.fullscreenElement);
    };
    window.addEventListener("resize", change);
    document.addEventListener("fullscreenchange", change);
    let raf = 0;
    function estimate() {
      let start = 0,
        n = 0;
      function frame(now: number) {
        if (!start) start = now;
        else n++;
        if (now - start < 1000) raf = requestAnimationFrame(frame);
        else setHz(Math.round((n * 1000) / (now - start)));
      }
      cancelAnimationFrame(raf);
      change();
      setHz(0);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    }
    estimate();
    addEventListener("focus", estimate);
    document.addEventListener("visibilitychange", estimate);
    window.addEventListener("resize", estimate);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("focus", estimate);
      document.removeEventListener("visibilitychange", estimate);
      window.removeEventListener("resize", estimate);
      window.removeEventListener("resize", change);
      document.removeEventListener("fullscreenchange", change);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = t("zh-CN", "en");
    document.title = t(
      "ScreenCheck 屏幕检测｜坏点、漏光与多屏对比",
      "ScreenCheck | Monitor Tests and Multi-Screen Comparison",
    );
  }, [en]);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!solid || visible) {
      setHint(false);
      return;
    }
    setHint(true);
    const timer = setTimeout(() => setHint(false), 1800);
    return () => clearTimeout(timer);
  }, [i, visible]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      warn(
        t(
          "此浏览器请使用系统全屏功能",
          "Use your browser’s fullscreen command",
        ),
      );
      setTimeout(() => warn(""), 3000);
    }
  }
  function open(a = true) {
    guide(a);
    dialog.current?.showModal();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || dialog.current?.open) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(i + (e.key === "ArrowRight" ? 1 : -1));
      }
      if (e.key === "Escape") go(0);
      if (e.key.toLowerCase() === "f") fullscreen();
      if (e.key === "?") open();
      if (e.key === " " && i === 6) {
        e.preventDefault();
        pause(!paused);
      }
      if (hidden && (e.key === "Tab" || e.key === "Enter")) {
        e.preventDefault();
        show(true);
      }
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  const fs = full ? t("退出全屏", "Exit fullscreen") : t("全屏", "Fullscreen");
  const syncText = sync
    ? count > 1
      ? t(count + " 个窗口已同步", count + " windows synced")
      : t("多屏同步", "Sync windows")
    : t("同步已关", "Sync off");
  const keys = [
    ["← →", t("切换测试", "Change test")],
    ["F", t("本屏全屏", "Toggle fullscreen")],
    ["Esc", t("退出全屏或回到文字", "Exit fullscreen or return to text")],
    ["Space", t("暂停或继续运动", "Pause or resume motion")],
    ["?", t("使用指南", "Guide")],
  ];
  return (
    <div
      className={
        "shell " +
        (i === 1 || i === 2 || i >= 8 ? "night " : "") +
        (solid ? "solid " : "") +
        (hidden ? "conceal" : "")
      }
      style={{ backgroundColor: colors[i - 7] }}
    >
      {solid && (
        <div className="absolute inset-0" onClick={() => show(!visible)} />
      )}
      {!hidden && (
        <>
          <header>
            <div className="bar">
              <div className="flex items-center gap-2 font-semibold text-xl tracking-tight">
                <MonitorCheck size={26} strokeWidth={2.2} />
                ScreenCheck
              </div>
              {canSync && (
                <button
                  id="status"
                  aria-pressed={sync}
                  onClick={() => toggle(!sync)}
                  title={t(
                    "同一浏览器中同步测试项目和语言",
                    "Sync tests and language in this browser",
                  )}
                >
                  {sync ? <Link2 /> : <Link2Off />}
                  {syncText}
                </button>
              )}
              <div className="ml-auto flex gap-1 items-center">
                <button
                  aria-label={t("使用指南", "Guide")}
                  title={t("使用指南 (?)", "Guide (?)")}
                  onClick={() => open()}
                >
                  <CircleHelp />
                  <span className="optional">{t("使用指南", "Guide")}</span>
                </button>
                {!local && import.meta.env.PROD && (
                  <a
                    id="save"
                    aria-label={t("下载离线版", "Download HTML")}
                    title={t("下载离线版", "Download HTML")}
                    download="ScreenCheck.html"
                    href="./ScreenCheck.html"
                  >
                    <Download />
                    <span className="optional">{t("离线版", "Download")}</span>
                  </a>
                )}
                <button
                  id="lang"
                  aria-label={t("Switch to English", "切换为中文")}
                  onClick={() => go(i, !en)}
                >
                  <Languages />
                  {t("EN", "中文")}
                </button>
              </div>
            </div>
          </header>
          <nav aria-label={t("选择测试", "Select test")}>
            <div className="modes">
              {icons.map((Icon, j) => (
                <button key={j} onClick={() => go(j)} aria-pressed={i === j}>
                  <Icon />
                  {names[l][j]}
                </button>
              ))}
            </div>
            <div className="swatches">
              {colors.map((c, j) => (
                <button
                  aria-label={names[l][j + 7]}
                  title={names[l][j + 7]}
                  key={j}
                  aria-pressed={i === j + 7}
                  onClick={() => go(j + 7)}
                >
                  <i style={{ backgroundColor: c }} />
                </button>
              ))}
            </div>
          </nav>
          {!solid && (
            <main>
              <h1>{titles[l][i]}</h1>
              <p>{tips[l][i]}</p>
              <section>
                <Scene i={i} en={en} paused={paused} />
              </section>
              {i === 6 && (
                <button
                  className="outlineBtn mt-3"
                  onClick={() => pause(!paused)}
                >
                  {paused ? <Play /> : <Pause />}
                  {paused ? t("继续", "Resume") : t("暂停", "Pause")}{" "}
                  <kbd>Space</kbd>
                </button>
              )}
            </main>
          )}
          <footer ref={footer}>
            <div className="bar">
              <button
                id="dims"
                onClick={() => open(false)}
                title={t("屏幕信息", "Display info")}
              >
                <Monitor />
                <span>
                  {screenSize.size} · DPR {screenSize.dpr}
                </span>
                <Info size={14} />
              </button>
              <div className="controls">
                <button
                  id="prev"
                  className="outlineBtn"
                  onClick={() => go(i - 1)}
                >
                  <ArrowLeft />
                  {t("上一项", "Prev")}
                </button>
                <span id="counter" aria-live="polite">
                  {String(i + 1).padStart(2, "0")} <em>/</em> 14
                </span>
                <button id="next" onClick={() => go(i + 1)}>
                  {t("下一项", "Next")}
                  <ArrowRight />
                </button>
              </div>
              <button
                id="fs"
                aria-label={fs}
                title={fs + " (F)"}
                onClick={fullscreen}
              >
                {full ? <Minimize /> : <Maximize />}
                <span>{fs}</span>
                <kbd>F</kbd>
              </button>
            </div>
          </footer>
        </>
      )}
      {(error || (hint && hidden)) && (
        <div role="status" className="toast">
          {error ||
            names[l][i] + t(" · 点击画面显示菜单", " · Tap for controls")}
        </div>
      )}
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        aria-labelledby="heading"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 id="heading" className="font-semibold text-xl">
              {help ? t("使用指南", "Guide") : t("屏幕信息", "Display info")}
            </h2>
            <button
              aria-label={t("关闭", "Close")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {help ? (
            <>
              <p>
                {t(
                  "将浏览器缩放恢复到 100%。使用左右方向键切换测试，点击色块进入纯色检测，再点画面找回菜单。",
                  "Reset zoom to 100%. Use arrow keys to change tests. Choose a swatch for solid color, then tap to restore controls.",
                )}
              </p>
              <p>
                {local
                  ? t(
                      "离线文件独立运行。需要多屏同步时请打开网页版。",
                      "Offline files run independently. Use the web app for sync.",
                    )
                  : t(
                      "多屏对照时，在同一浏览器中为每块屏打开一个窗口。同步只影响测试项目和语言，全屏需分别开启。",
                      "Open one window per monitor in this browser. Tests and language sync. Enter fullscreen separately.",
                    )}
              </p>
              <p>
                {t(
                  "用红绿蓝白找坏点，用灰色看偏色，用黑色看亮角。结果需肉眼判断，网页无法测量真实色准。",
                  "Check pixels on red, green, blue and white. Look for tint on gray and bright corners on black. Visual checks cannot measure color accuracy.",
                )}
              </p>
              {keys.map(([k, v]) => (
                <div className="line" key={k}>
                  {v}
                  <kbd>{k}</kbd>
                </div>
              ))}
            </>
          ) : (
            <>
              {[
                [t("屏幕逻辑尺寸", "Logical screen"), screenSize.size],
                [t("浏览器视口", "Viewport"), screenSize.view],
                [t("设备像素比", "Pixel ratio"), String(screenSize.dpr)],
                [
                  t("页面绘制帧率", "Page frame rate"),
                  hz ? "≈ " + hz + " fps" : "…",
                ],
              ].map(([k, v]) => (
                <div className="line" key={k}>
                  {k}
                  <code>{v}</code>
                </div>
              ))}
              <p className="mt-4">
                {t(
                  "浏览器缩放会影响像素比。逻辑尺寸不能代表面板物理分辨率，页面帧率也可能低于实际刷新率。",
                  "Zoom affects pixel ratio. Logical size is not native resolution. Page frame rate may be lower than display refresh rate.",
                )}
              </p>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && !local && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
