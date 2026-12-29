# 验收记录（如实版）

日期：2026-12-29（Asia/Shanghai）。最终审美与体验以你人工验收为准。

## 2026-12-29 下午补充：工程护栏实测

- `npm run preflight`：本机可写、Edge 可用、Cloudflare CLI 已授权、GitHub CLI 已授权；Cloudflare 和 GitHub Pages 均通过本机直连 HTTPS 200；自动列出只能人工完成的三项验收。
- `npm run check:smoke`：**23/23 通过**。覆盖生产包启动、标题、九幕顺序、每一道切换边界、`start/pause/resume/stop` 生命周期、首尾循环、暂停后时钟冻结、继续后恢复、前后按钮、零报错/零失败请求/同源请求、calm+low-power 降级。
- `npm run check:layout`：首次运行抓到手机端上一幕/下一幕两个按钮只有 42×42px，改为 44×44px 后 **0 失败**。最终桌面/手机九幕全部通过，实测中心偏移表见 [`DELIVERY.md`](DELIVERY.md)；桌面总览图和手机总览图已实际生成并查看。
- `npm run deliver`：已完整跑通一次，包括预检、两套检查、构建、Cloudflare 发布、GitHub Pages API 发布、两端公网复核。Cloudflare 该次部署 `https://b71cb373.notes-for-xx.pages.dev`；GitHub `gh-pages` 提交 `82bd7b87e741917b26c822cf7f70a8ab04775388`，树与本地构建一致。公网检查现在会比较远端带哈希资源与本地 `dist/index.html`，因此旧缓存/尚在构建的镜像不会被误报为新版。
- `.githooks/pre-commit` 已通过 `core.hooksPath=.githooks` 启用；`npm install` 的 `prepare` 会自动设置。本环境实际提交 `9ce2e5f` 时钩子完整跑过并通过（SMOKE 23/23，LAYOUT 0 failure），随后提交 `51f49e5` 同样通过。
- GitHub Actions `guardrails` 工作流已真实运行：第一次在 `9ce2e5f` 上通过；升级到当前 `actions/checkout@v7`、`actions/setup-node@v7`、`actions/upload-artifact@v7` 后，在 `51f49e5` 上再次通过（run `52454754188`、`52455305058`，约 1 分 19–20 秒），并成功上传 `layout-review-51f49e5…` 版式产物。
- 环境中已设置本仓库 `git config http.version HTTP/1.1`；Windows 工作区 ACL 已在早前修复并持续可写。所有本地/CI 检查共用一个浏览器发现器，优先系统 Edge/Chrome/Chromium，再找 Playwright 缓存，不再因额外引擎安装清掉缓存而失效。

## 已实际验证

### 1. 公网可访问

- Cloudflare Pages：`https://notes-for-xx.pages.dev/` 普通 HTTPS 请求返回 200，标题 `想想，我喜欢你`（无结尾句号），页面内容已是新版。
- GitHub Pages：API 报告 `status: built`、`https_enforced: true`，对应提交 `fe91c3da9aa35ee0e62c77272f6548433f833694`。本机 DNS 对 `github.io` 解析超时，因此用公共 DNS 取得 GitHub Pages 边缘 IP 后，经 HTTPS（证书校验通过）访问返回 200，标题与新构建资源哈希均为新版。
- 分享图 `https://notes-for-xx.pages.dev/og.png` 已更新为无句号版；页面 `og:url`、`og:image`、`canonical` 已指向 Cloudflare 主地址。
- 索引策略：页面 `noindex, nofollow, noarchive, nosnippet, noimageindex`；`robots.txt` 全站 Disallow。没有登录、数据库、Cookie、统计脚本或音频。

### 2. 公网完整自动轮播

在最终 Cloudflare 公网版本上，用系统 Edge（Chromium 内核）无头、1440×900、`?qa&quality=high` 实测一整轮，未操作、未刷新：

| 到达幕 | 观察时刻（加载起） |
| --- | --- |
| opener 先打个直球 | 1.9s |
| chat 打了又删 | 8.6s |
| receipt 嘴硬小票 | 19.4s |
| wave 彩虹人浪 | 27.6s |
| stickers 真心话贴纸 | 35.3s |
| firefly 萤火成字 | 43.0s |
| foil 会反光的真心话 | 52.8s |
| brush 一笔一画 | 61.1s |
| finale 最后，认真说 | 72.9s |
| opener 第二轮 | 82.6s |

结果：九幕全部依次自动出现并回到第一幕；控制台错误/异常 0；四套字体全部 loaded；金属字实际进入 `webgl` 路径；手写在 61.1s 到达时已经写完并进入停留。

### 3. 手机端与视觉中心

- 390×844 手机视口、DPR 2 实际渲染并逐幕看过截图；1440×900 桌面逐幕截图。
- 所有幕的滚动宽度等于视口宽度（无横向溢出）；标题文字完整显示。
- 第一幕改为手机/桌面都居中；用暗色墨迹像素包围盒测光学中心（1440px 桌面，屏幕中轴 720）：第一行“想想，”中心约 724（+4px），第二行“我喜欢你”约 719（−1px）；手机第一行约 196.5（中轴195），第二行约195。 
- 其余分镜在去句号后按各自实际构图核对：贴纸、彩虹人浪、粒子、金属、手写和终章均重新排版；手写落款＋印章也整体同轴居中。聊天、小票原本居中的纸张/面板没有为了“统一”而乱动。
- 降级静态版（`?motion=calm`）九幕均实际截图确认主句完整、无排版溢出；`?quality=low` 的金属幕由 CSS 渐变字承接。

### 4. Git

- 源码已提交并推送到 `TomasLi2023/notes-for-xx` 的 `main`；`gh-pages` 为独立静态构建提交。记录以最终 `git log` 为准。

## 尚未完成 / 风险

- **没有实体 iPhone、Android、微信内置浏览器或真实 4G 网络测试**。目前是 Windows Edge 无头 + 手机视口仿真；真实微信/iOS 对 CSS `color-mix`、WebGL 性能、内嵌浏览器缓存可能有差异，需要你手机实测。
- **没有真人冷读者实验**，也没有大样本 A/B。两档轮播（九幕约 67s 标称时长 vs 五幕慢剪）和可选触摸彩蛋都保留在代码里，但最终节奏、幽默尺度、审美由你人工验收决定；自动测试只能证明“能播完、无报错、无溢出”。
- **真实中端机帧率未测**。高画质下粒子幕/WebGL 幕有低功耗降级路径，但未在真机用性能面板验收 60fps；若你的手机发热或卡顿，先加 `?quality=low`。
- 微信/QQ 对分享卡片的真实抓取未验证；只验证了元数据、图片资源与公版 OG 规格。Cloudflare `pages.dev` 在部分国内聊天软件内可能被二次提示，需要真机转发确认。
- GitHub Pages 在本机运营商 DNS 下不可直接解析；Cloudflare 主站本机正常。若访客网络也无法解析 `github.io`，请分享 Cloudflare 地址。

## 设计取舍留痕

- **丰富九幕 vs 精简五幕**：最终默认选九幕，因为在不牺牲单幕可读性与零报错的前提下，能覆盖动态字、聊天 UI、印刷/票据、运动排版、贴纸、Canvas 粒子、WebGL、笔顺手写、宋体终章九种真正不同的前端语法，符合“各种方式花式表达”。`?cut=slow` 保留慢剪五幕供人工对比。
- **自动播放 vs 必须触摸**：主句自动播完；彩蛋只做加分项，触摸不是看懂的必要条件。实机触摸反馈仍待人工验收。
- **重 WebGL vs 轻量替代**：镜面幕高画质使用原生 WebGL；低功耗/减少动态效果自动回退 CSS 渐变字。总静态包约 619 KB，无运行时框架，无服务器。
- **句号**：按你最新要求，两个站点、九幕、标题、分享图和降级版本均删除主句结尾句号；没有连带删除旁白里的正常标点。
