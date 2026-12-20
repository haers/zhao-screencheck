import { useEffect, useRef, useState } from "react";
export const colors = [
  "#ffffff",
  "#808080",
  "#202020",
  "#000000",
  "#ff0000",
  "#00ff00",
  "#0000ff",
];
export const names = [
  [
    "文字",
    "代码",
    "行情图",
    "细线",
    "灰阶",
    "渐变",
    "运动",
    "纯白",
    "中灰",
    "深灰",
    "纯黑",
    "红色",
    "绿色",
    "蓝色",
  ],
  [
    "Text",
    "Code",
    "Chart",
    "Lines",
    "Grayscale",
    "Gradients",
    "Motion",
    "White",
    "Gray",
    "Charcoal",
    "Black",
    "Red",
    "Green",
    "Blue",
  ],
];
export const titles = [
  [
    "文字清晰度",
    "深色代码",
    "行情图细节",
    "细线与像素",
    "灰阶对比",
    "色彩渐变",
    "运动拖影",
  ],
  [
    "Text clarity",
    "Dark code",
    "Chart details",
    "Fine lines",
    "Grayscale",
    "Color gradients",
    "Motion clarity",
  ],
];
export const tips = [
  [
    "比较不同字号的笔画与间距，留意小字边缘是否清晰。",
    "观察深色背景下的浅色小字，留意文字周围是否有光晕。",
    "对照模拟行情里的细线和数字，观察红绿边缘是否清楚。",
    "检查彩色小字是否重影、条纹是否粘连。系统缩放会影响结果。",
    "观察相邻色块的明暗差别，尤其是接近黑色和白色的几格。",
    "从左向右观察，留意颜色过渡中是否出现明显的条带。",
    "跟随移动文字观察拖影。浏览器帧率会影响结果。",
  ],
  [
    "Compare letter spacing and strokes. Look for blurry edges at smaller sizes.",
    "Check small text for halos and dim comments for readability.",
    "Inspect colored lines and numbers on this simulated chart.",
    "Look for color fringing and merged lines. Display scaling affects this test.",
    "Check adjacent steps, especially near black and white.",
    "Look for visible bands across each gradient.",
    "Follow the text to check for trails. Browser frame rates affect this test.",
  ],
];
function Lines() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!,
      g = c.getContext("2d")!;
    function draw() {
      const d = devicePixelRatio;
      c.width = Math.round(c.clientWidth * d);
      c.height = Math.round(c.clientHeight * d);
      const h = Math.floor(c.height / 8);
      for (let w = 1; w <= 4; w++) {
        const top = (w - 1) * 2 * h;
        for (let x = 0; x < c.width; x += 2 * w) g.fillRect(x, top, w, h - 4);
        for (let y = 0; y < h - 4; y += 2 * w)
          g.fillRect(0, top + h + y, c.width, w);
      }
    }
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    draw();
    window.addEventListener("resize", draw);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, []);
  return (
    <>
      <div className="mb-4 font-mono text-sm text-red-600">
        RGB 4:4:4 · 0123456789{" "}
        <span className="text-blue-700">Aa Bb Cc 0123456789</span>
      </div>
      <canvas className="h-64 w-full" ref={ref} />
    </>
  );
}
function Chart() {
  return (
    <svg viewBox="0 0 940 320" className="w-full">
      {Array.from({ length: 7 }, (_, j) => (
        <g key={j} transform={"translate(0 " + (30 + j * 42) + ")"}>
          <path stroke="#383838" d="M0 0H850" />
          <text x="862" y="5" fill="#ccc" fontSize="14">
            {(42180 - j * 15).toFixed(2)}
          </text>
        </g>
      ))}
      {Array.from({ length: 70 }, (_, j) => {
        const y = (i: number) =>
            182 + 48 * Math.sin(i * 0.23) + 18 * Math.cos(i * 2) - i * 0.85,
          a = y(j - 1),
          b = y(j);
        return (
          <path
            key={j}
            transform={"translate(" + (j * 12 + 8) + " " + Math.min(a, b) + ")"}
            stroke={a > b ? "#42e6ae" : "#ff6464"}
            d={
              "M0 -11v" +
              (Math.abs(a - b) + 22) +
              "M-3 0h6v" +
              Math.max(1, Math.abs(a - b)) +
              "h-6Z"
            }
            fill={a > b ? "#42e6ae" : "#ff6464"}
          />
        );
      })}
    </svg>
  );
}
export function Scene({
  i,
  en,
  paused,
}: {
  i: number;
  en: boolean;
  paused: boolean;
}) {
  if (i === 0)
    return (
      <>
        {[12, 14, 16, 18, 22].map((z) => (
          <article key={z}>
            <small>{z} px</small>
            <span style={{ fontSize: z }}>
              {en
                ? "Morning light reveals the distant hills."
                : "清晨的微光穿过窗帘，远山渐渐清晰。"}
            </span>
            <b style={{ fontSize: z }}>Aa 0O 1Il 8B</b>
          </article>
        ))}
      </>
    );
  if (i === 1)
    return (
      <pre className="text-left leading-loose whitespace-pre-wrap break-all">
        <span className="text-neutral-400">
          {en ? "// Mean pixel brightness" : "// 计算像素平均亮度"}
        </span>
        {"\n"}
        <span className="text-purple-300">function </span>mean(pixels) {"{\n  "}
        <span className="text-sky-300">const </span>sum = pixels.reduce((a, b)
        =&gt; a + b, 0){"\n  "}
        <span className="text-purple-300">return </span>sum / pixels.length
        {"\n}\n\n"}
        <span className="text-emerald-300">console.log</span>(mean([64, 128,
        192]))
      </pre>
    );
  if (i === 2) return <Chart />;
  if (i === 3) return <Lines />;
  if (i === 4)
    return (
      <>
        {[
          [0, 2, 4, 6, 8, 10, 12, 16, 20, 24],
          [32, 48, 64, 80, 96, 112, 128, 144, 160, 176],
          [224, 232, 238, 242, 245, 247, 249, 251, 253, 255],
        ].map((row) => (
          <div className="my-3 grid grid-cols-10" key={row[0]}>
            {row.map((x) => (
              <div
                className="grid h-20 place-items-center font-mono text-[10px] sm:text-xs"
                key={x}
                style={{
                  background: "rgb(" + x + " " + x + " " + x + ")",
                  color: x < 120 ? "white" : "black",
                }}
              >
                {x}
              </div>
            ))}
          </div>
        ))}
      </>
    );
  if (i === 5)
    return (
      <>
        {["white", "red", "lime", "blue", "cyan"].map((c) => (
          <div
            className="my-2 h-12"
            key={c}
            style={{ background: "linear-gradient(to right,black," + c + ")" }}
          />
        ))}
      </>
    );
  return <Motion paused={paused} />;
}
function Motion({ paused }: { paused: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box}>
      {[180, 360, 720].map((v) => (
        <div key={v} className="mb-4 text-left font-mono text-xs">
          {v} px/s
          <div className="track">
            <div
              style={{
                animationDuration: (width + 130) / v + "s",
                animationPlayState: paused ? "paused" : "running",
              }}
            >
              Aa 123456
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
