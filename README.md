# ScreenCheck

[打开屏幕检测工具](https://haers.github.io/zhao-screencheck/) · [Download offline HTML](https://haers.github.io/zhao-screencheck/ScreenCheck.html)

免费的显示器对照工具，支持中英文。用文字、代码、模拟行情、细线、灰阶、渐变和运动画面对比显示效果，也可以用七种纯色检查坏点、色偏和暗场亮角。结果由使用者目测，页面不测量硬件色准或刷新率。

Open the website to compare displays, or download the standalone HTML for offline use. Open the same URL in each window of the same browser profile to sync test scenes. Each window controls its own fullscreen state. The standalone file runs independently.

## 本地开发 · Development

Requires Node.js 24 and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

Publish the generated `dist` directory to a static host. Run `pnpm verify` with Google Chrome installed to check browser interactions, caching, and downloads.

## License

[MIT](LICENSE)
