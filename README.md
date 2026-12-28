# 给想想的一封动态来信

核心句：**想想，我喜欢你**

语气是好朋友：先打个直球，再嘴硬、玩贴纸、放萤火虫，最后认真说完。全站九幕自动轮播并循环，纯静态、无后端、无追踪、无声音、无账号。

## 现在就能打开

| 站点 | 地址 | 说明 |
| --- | --- | --- |
| Cloudflare Pages（主） | <https://notes-for-xx.pages.dev/> | 持链接可看；`noindex` + `robots.txt` 禁止收录 |
| GitHub Pages（备用镜像） | <https://tomasli2023.github.io/notes-for-xx/> | 同一份构建产物；本机 DNS 解析不了 `github.io`，已通过公共 DNS 解析后的 HTTPS 请求验证为 200 |
| 本地开发预览 | <http://127.0.0.1:4173/> | 运行 `npm run dev` 后可用；改源码后浏览器会自动刷新 |

> 这份代码里主句、页面标题、分享图都**没有结尾句号**；辅助文案（如小票备注、动画旁白）保留正常标点。

## 九幕

| # | 分镜 | 前端手法 |
| --- | --- | --- |
| 01 | 先打个直球 | 得意黑动态字、居中太阳圆、彩色纸屑点击彩蛋 |
| 02 | 打了又删 | 聊天 UI、逐字输入/退格、打气发送、气泡弹出 |
| 03 | 嘴硬小票 | 模拟热敏打印、票据排版、橡皮章盖印 |
| 04 | 彩虹人浪 | 七色竖列、运动学波动、指针/触摸人浪 |
| 05 | 真心话贴纸 | 模切贴纸、散落飞入、悬停/点按回弹 |
| 06 | 萤火成字 | Canvas 2D 数千粒子采样、汇聚成字、轻触重聚 |
| 07 | 会反光的真心话 | 原生 WebGL 液态金属字、鼠标/触摸涟漪；低功耗自动降级为 CSS 镜面渐变字 |
| 08 | 一笔一画 | Hanzi Writer 笔顺数据逐笔书写、米字格、朱印落款 |
| 09 | 最后，认真说 | 思源宋体粗细对比、手绘下划线、点按点头、P.S. |

每幕一个独立视觉世界；句号退场后所有文字重新放大并做过墨迹光学居中。

## 操作与无障碍

- 自动播放；底部进度条可点任意幕，左右按钮/方向键切幕，空格可暂停/继续，`Home`/`End` 到首尾幕。
- `?scene=finale`（或 `1`–`9`）可直接打开某一幕；`?cut=slow` 为五幕慢剪版，`?cut=rich` 为默认九幕。
- 系统“减少动态效果”或 `?motion=calm`：静态构图轮播，仍完整呈现主句。
- `?quality=low`：跳过 WebGL、减少萤火虫数量。
- `?touch=off`：关闭可选触摸彩蛋（不影响自动播放）。
- 音频不存在；无第三方统计、Cookie 或持久化追踪。

## 本地运行

```powershell
npm install
npm run dev
npm run build
```

要求 Node.js ≥ 20.19。开发用 Vite 8；运行时不依赖框架。生产产物共 **29 个文件、约 619 KB**（含全部字体、分享图和图标）。

## 部署

```powershell
# Cloudflare Pages（已授权；先构建）
npm run build
npm run deploy:cloudflare

# GitHub Pages（使用本机 gh 登录态 + Git Database API 上传 dist）
npm run deploy:github
```

- Cloudflare 项目名 `notes-for-xx`，生产分支 `main`，最新部署：<https://b8ae96c2.notes-for-xx.pages.dev>（别名 <https://notes-for-xx.pages.dev/>）。
- GitHub 仓库：<https://github.com/TomasLi2023/notes-for-xx>。`main` 是源码，`gh-pages` 是构建产物。最新 Pages 构建提交 `fe91c3da9aa35ee0e62c77272f6548433f833694`，API 状态 `built`。
- 部署记录见 [`docs/deployment.json`](docs/deployment.json)。
- 字体构建脚本在 [`tools/build-fonts.py`](tools/build-fonts.py)。为控制首屏体积，成品字体是从本机可变字体/OFL 字体裁出的子集，只包含站内用到的字。

## 验收状态

见 [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)。简短版：Cloudflare 公网版本已用真实浏览器无头模式从第 1 幕自动播到第 9 幕并回到第 1 幕，控制台零报错；**真机 iOS/Android、微信内置浏览器、真人冷读与最终审美验收仍由你人工确认**。

## 第三方

- 得意黑 Smiley Sans（OFL-1.1）
- Noto Sans SC / Noto Serif SC（OFL-1.1）
- DM Mono（OFL-1.1）
- Hanzi Writer（MIT）及汉字笔顺数据（Arphic Public License）
