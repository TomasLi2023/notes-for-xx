# 工作区导航

- 开始实现或发布前先跑 `npm run preflight`：它给出当前网络的真实可达托管、授权与只能人工验收的项目。先发一个可打开的最小切片，参考 [交付手册](docs/DELIVERY.md)。
- 交付预览或提交前运行 `npm run check`：跨幕运行时冒烟 + 桌面/手机版式几何回归。Git hook 与 CI 也执行同样的检查；不要用本地开发服务器地址冒充公网交付。
- 发布用 `npm run deliver`；站点配置与人工验收边界在 [site.config.json](site.config.json)，历史实测在 [验收记录](docs/ACCEPTANCE.md)。
