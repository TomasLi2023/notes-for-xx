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

## 工程护栏

```powershell
npm run preflight      # 开工前：托管授权、浏览器、本机/公网可达性、人工验收边界
npm run check:smoke    # 真生产包：九幕边界、lifecycle、暂停/继续、按钮、同源请求、降级模式
npm run check:layout   # 桌面+手机：墨迹光学居中、裁切/溢出、面板居中和触控尺寸
npm run check          # 以上两套回归检查
npm run deliver        # 预检 → 检查 → 构建 → Cloudflare → GitHub Pages → 公网字节复核
```

`npm install` 会通过 `prepare` 把 Git hooks 指向仓库内的 `.githooks`；以后每次 `git commit` 都会先跑冒烟和版式回归。GitHub Actions 的 `guardrails` 工作流在 push/PR 时运行同样两套检查并上传版式报告与手机/桌面总览图。第一次可运行的切片就可以先 `npm run publish:cloudflare`，不要等精修完才拿到公网链接。详见 [`docs/DELIVERY.md`](docs/DELIVERY.md)。

## 部署

```powershell
# 一条命令完成检查、两端发布和公网复核（网络类步骤失败自动重试）
npm run deliver

# 或单独使用
npm run publish:cloudflare   # 构建 + 主站发布 + 公网检查
npm run deploy:github        # GitHub Pages 镜像（gh 登录态 + Git Database API）
```

- Cloudflare 项目名 `notes-for-xx`，生产分支 `main`，生产别名 <https://notes-for-xx.pages.dev/>；该次发布的直连部署：<https://b71cb373.notes-for-xx.pages.dev>。
- GitHub 仓库：<https://github.com/TomasLi2023/notes-for-xx>。`main` 是源码，`gh-pages` 是构建产物。最新 Pages 构建提交 `82bd7b87e741917b26c822cf7f70a8ab04775388`，API 状态 `built`。
- 部署记录见 [`docs/deployment.json`](docs/deployment.json)。
- 字体构建脚本在 [`tools/build-fonts.py`](tools/build-fonts.py)。为控制首屏体积，成品字体是从本机可变字体/OFL 字体裁出的子集，只包含站内用到的字。

## 验收状态

见 [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md)。简短版：真实自动轮播已覆盖九幕并回到第一幕，控制台零报错；新回归门禁覆盖每次切幕、版心墨迹中心、裁切与触控尺寸，并真实验证两个公网地址的哈希资源与本地构建一致。**真机 iOS/Android、微信内置浏览器、真实网络帧率、真人冷读与最终审美验收仍由你人工确认**。

## 第三方

- 得意黑 Smiley Sans（OFL-1.1）
- Noto Sans SC / Noto Serif SC（OFL-1.1）
- DM Mono（OFL-1.1）
- Hanzi Writer（MIT）及汉字笔顺数据（Arphic Public License）
