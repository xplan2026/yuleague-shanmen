# 渝乐盟 · 巴渝修仙宗门（YULEAGUE）

> 立根巴渝，以器御道。聚端侧智能之锐气，行竞技江湖之豪情，传万界声影之玄音。

渝乐盟（股份有限公司）的企业落地页，古风修仙宗门风格，主视觉采用「云海青空」配色的背景图（`src/assets/hero-background.png`），整体配色取自该图。

## 技术选型

- **核心框架**：Vanilla JS（原生 JavaScript）+ HTML5 + CSS3（无重型框架，便于 Cloudflare Pages 极速加载）
- **样式**：原生 CSS + CSS Variables 管理主题色
- **图标**：Font Awesome 6（免费版）
- **部署**：Cloudflare Pages + GitHub Actions（CI/CD）
- **代码风格**：`<script type="module">` 模块化，便于二期迭代

## 目录结构

```text
.
├── .github/workflows/deploy.yml   # Cloudflare Pages 自动部署工作流
├── public/                        # 静态资源（构建时复制到 dist）
│   ├── assets/favicon.svg         # 宗门令牌图标
│   └── robots.txt
├── src/                           # 源文件
│   ├── assets/
│   │   └── hero-background.png    # Hero 背景图（云海青空）
│   ├── css/
│   │   ├── style.css              # 主样式（古风主题变量）
│   │   ├── peaks.css              # 三峰详情页专用样式
│   │   └── animations.css         # 入场动画（云雾/墨迹渐显）
│   ├── js/
│   │   ├── main.js                # 主逻辑（滚动、菜单、入场动画）
│   │   └── particles.js           # 墨点粒子背景（轻量 Canvas）
│   ├── peaks/                     # 三峰详情页
│   │   ├── tech.html              # 天机峰 · 乐盟科技
│   │   ├── esports.html           # 演武峰 · 乐盟竞技
│   │   └── mcn.html               # 传音峰 · 乐盟MCN
│   └── index.html                 # 山门正殿（入口页面）
├── _redirects                     # Cloudflare 重定向配置
├── .env.example                   # 环境变量示例
├── .env                           # 环境变量（本地/CI，已被 gitignore）
└── README.md                      # 项目功法说明
```

## 本地预览

本项目为纯静态站点，可直接用任意静态服务器打开：

```bash
# Python
python3 -m http.server 8080 --directory src

# 或 Node
npx serve src
```

浏览器访问 `http://localhost:8080` 即可预览。

## 部署到 Cloudflare Pages

1. 在 Cloudflare 控制台创建 Pages 项目，项目名与 `.env` 中 `CLOUDFLARE_PROJECT_NAME` 一致（默认 `yuleague-landing`）。
2. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中配置以下 Secrets（变量名与工作流对齐）：

   | Secret 名 | 说明 |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | Cloudflare API Token（需 Pages 编辑权限） |
   | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Account ID |
   | `CLOUDFLARE_PROJECT_NAME` | Cloudflare Pages 项目名称 |

3. 推送 `main` 分支，GitHub Actions 会自动构建并部署到 Cloudflare Pages。

## 页面区块

- **山门（Hero）**：宗门正殿，墨点粒子背景
- **三峰立派**：天机峰（乐盟科技）、演武峰（乐盟竞技）、传音峰（乐盟MCN）
- **法宝陈列**：Territory（分神领地）、Warden（监天印）、端侧企业AI落地（FDA）、台球英雄榜（乾坤台球谱）
- **投帖**：联系邮箱 `xplan2026@163.com`

## 二期扩展

- PWA 配置，落地页可存入手机桌面
- Three.js / CSS 漂浮灵兽或飞剑增强沉浸感
- 中英双语切换（`/en` 路由）
