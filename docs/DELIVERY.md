# 交付与回归手册

这份文档解释怎样避免这次已经发生过的三类返工：**坏在最后一幕才出现、公网地址来得很晚、版心靠肉眼判断**。

## 开工先拿能力卡

```powershell
npm run preflight
```

`tools/delivery-preflight.mjs` 只读检查并打印：

- 工作区是否可写、本地 Chromium 系浏览器路径；
- `gh` 登录态、`wrangler` 登录态（不打印 token）；
- 主站和备用站的本机 DNS、公共 DNS、直连 HTTPS 状态、标题、响应时间；
- 本机优先用哪个地址验收，哪些项目只能人工做。

当前环境：Cloudflare 已授权且本机直连；GitHub CLI 已授权，Pages 可用作镜像；浏览器直接使用系统 Edge，不依赖 Playwright 缓存。`git config http.version HTTP/1.1` 已在本仓库设置，避免普通 HTTPS push 被网络重置。若预检显示某个站点在本机被 DNS 挡住，不要把它当本机主验收地址。

## 1. 跨幕运行时冒烟

```powershell
npm run check:smoke
```

**不是看本地 dev server**：`tools/smoke.mjs` 先构建真实生产包，用 Vite preview 起静态服务，再用自动发现的本机浏览器驱动同一个章节控制器。

完成标准（当前 23 项）：

- 九个章节按 `opener → chat → … → finale → opener` 全部经过；
- 每次切换后活动场景存在，`start/pause/resume/stop` 都是函数；
- 暂停按钮冻结时钟，继续按钮恢复，下一幕/上一幕按钮可用；
- 页面无 `pageerror`、无 console error、无 4xx/失败请求、无跨域外部请求；
- 标题与文案无结尾句号；
- `?motion=calm&quality=low` 的静态降级分支进入 CSS fallback 并显示完整主句。

这类检查会在 2026-12-29 实际抓住并防住一次回归的同类缺陷：手写幕曾用 `this.stop = periodNode` 覆盖 `stop()`，前八幕单看都正常，直到第八幕切第九幕才抛 `TypeError`。以后任何覆盖生命周期方法的改动都会在这套检查里直接变红。

## 2. 桌面/手机版式几何回归

```powershell
npm run check:layout
```

`tools/check-layout.mjs` 用 DPR 1 实际截图和 `pngjs` 读取像素，输出到被 Git 忽略的 `docs/review/`：

- `contact-desktop.png`、`contact-mobile.png`：九幕一张图，先整体看，再按需打开单幕原图；
- `layout-report.json`：每个像素盒、中心、容差、DOM 关键框的原始数据。

检查两类证据：

1. **像素墨迹**：第一幕/终章的中性深色字、贴纸的奶油色模切边、手写墨迹、萤火粒子和金属高光分别取掩膜，计算最左/最右墨迹边界的中点与视口中轴之差。
2. **DOM 容器**：聊天面板、小票纸、七色轨道、手写落款组按布局中轴检查；同时检查横向溢出、元素是否被视口裁切，以及 `.ctl` ≥44×44px、进度按钮 ≥24×24px。

当前实测（符号为正代表偏右）：

| 分镜 | 桌面 1440（中轴 720） | 手机 390（中轴 195） | 测量对象 |
| --- | ---: | ---: | --- |
| opener | −0.5px | 0.0px | 标题墨迹包围盒 |
| chat | 0.0px | 0.0px | 对话面板 DOM |
| receipt | 0.0px | 0.0px | 小票纸 DOM |
| wave | 0.0px | 0.0px | 七条等宽色轨 |
| stickers | 0.0px | +2.0px | 模切白边 |
| firefly | +1.0px | +4.0px | 亮粒子列/行包围盒 |
| foil | +1.5px | +2.0px | 金属高光像素包围盒 |
| brush | +0.5px / 落款组 −0.01px | −1.0px / 落款组 0.0px | 墨迹 / DOM |
| finale | +4.0px | +2.0px | 标题墨迹包围盒 |

容差为桌面 ±10.08px、手机 ±4px（约视口宽的 0.7%–1%，容许抗锯齿与粒子闪烁）。这只是“用户明确要求主轴居中”的版式不变量，不把居中强加给所有未来设计。发现手机右侧两颗切幕按钮原为 42×42px，已修为 44×44px，重跑 0 失败。

## 3. Git 门禁与 CI

- `.githooks/pre-commit` 顺序执行 `tools/smoke.mjs` 和 `tools/check-layout.mjs`；任一红灯都会阻止提交。
- `npm install` 的 `prepare` 运行 `tools/install-hooks.mjs`，执行 `git config core.hooksPath .githooks`。本仓库已经设置。
- `.github/workflows/check.yml` 在 push / pull request 到 `main` 时用 Ubuntu + Node 24 跑同样两套检查，并把 `docs/review` 上传为 Actions artifact。
- 机械问题编码成检查；不需要为此增加一条“变量不要重名”“提交前要小心”的说明。

## 4. 一条命令交付

```powershell
npm run deliver
```

`tools/deliver.mjs` 严格按顺序：

1. 交付预检；
2. 运行冒烟与版式回归；
3. 重建生产包；
4. 发布 Cloudflare Pages（网络类失败自动重试最多 3 次）；
5. 用 `gh` + Git Database API 更新 GitHub Pages 的 `gh-pages` 树（重试 2 次）；
6. 对两个公网 URL 做 HTTP/HTTPS 与页面内容验证（重试 2 次）。

`tools/check-public.mjs` 不只检查“域名返回 200”：它核对真实公网 HTML 的标题、分享元数据、canonical、noindex、分享 PNG，并把远端引用的带哈希 JS/CSS/字体与本机 `dist/index.html` 对比。这样 GitHub Pages 尚在构建、仍是上一版哈希时会被判失败，不会被误报为已同步。若 Pages API 刚完成而 CDN 尚未刷新，等几十秒重跑即可。

**首次可见就发布**：早期只有第一幕可跑时，用 `npm run publish:cloudflare` 先得到可转发链接，再迭代九幕；最终完成后才用 `npm run deliver` 做完整闸门。不要把“最终精修完成”当作第一次发布的先决条件。

## 5. 仍然只能由人验收

工具不会把下面的空缺伪装成绿色：

- 实体 iPhone / Android / 微信内置浏览器；
- 真实蜂窝网络、中端机的帧率与耗电；
- 收件人收到的真实分享卡片渲染；
- 真人冷读、朋友语气的分寸、最终审美。

这些写在 `site.config.json` 与预检输出的固定位置，交付时主动移交，不等用户问起。
