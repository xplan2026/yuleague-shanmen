---
name: git-dual-push
description: >
  将当前分支同时推送到 cnb.cool (cnb) 和 GitHub (github) 两个远程仓库。
  当用户说"提交并双推"、"双推"、"commit and push"、"提交+双推"、"推送到两个仓库"、"push to both remotes"时加载本 Skill。
  自动检查并修复两个 remote 的 Token 认证配置（CNB 用 cnb 用户 Token，GitHub 用 GITHUB_API_TOKEN）。
version: 2.1.0
---

# git-dual-push — 双推 Skill

将当前分支同时推送到 cnb.cool 和 GitHub 两个远程仓库。

## 触发条件

用户说"提交并双推"、"commit and push"、"双推"、"提交+双推"、"推送到两个仓库"时加载本 Skill。

## 执行流程

### 1. 确认远程仓库配置

检查两个 remote 是否已正确配置（以 `.env` 文件为准）：

```
cnb     → https://cnb.cool/erhu-agent/ShanMen.git
github  → https://github.com/xplan2026/yuleague-shanmen
```

**cnb（CNB）认证**：URL 必须携带 CNB 用户认证（`https://cnb:<TOKEN>@cnb.cool/erhu-agent/ShanMen.git`）。
CNB Token 与用户名定义在 `/workspace/.env` 中：

| 键 | 定义文件 | 值 |
|----|---------|-----|
| 仓库 | `.env` | `https://cnb.cool/erhu-agent/ShanMen` |
| Git Username | `.env` | `cnb` |
| Token | `.env` | `Token: <值>` |

检查/修复 cnb：

```bash
# 检查当前配置
git remote get-url cnb

# 修复：cnb 不存在或 URL 无 Token 时，从 .env 读取 Token 后设置
cnb_token=$(sed -n 's/^Token://p' /workspace/.env | tr -d ' ')
git remote add cnb "https://cnb:${cnb_token}@cnb.cool/erhu-agent/ShanMen.git" 2>/dev/null \
  || git remote set-url cnb "https://cnb:${cnb_token}@cnb.cool/erhu-agent/ShanMen.git"
```

**github（GitHub）认证**：URL 必须携带 Token（`https://xplan2026:<TOKEN>@github.com/...`）。
Token 变量 `GITHUB_API_TOKEN` 定义在 `/workspace/.env` 中（注意：不在 `.env.codebuddy`）。

如果 `github` 远程不存在，添加：

```bash
gh_token=$(sed -n 's/^GITHUB_API_TOKEN=//p' /workspace/.env | tr -d ' ')
git remote add github "https://xplan2026:${gh_token}@github.com/xplan2026/yuleague-shanmen.git"
```

如果 `github` 远程 URL 不含 Token，更新：

```bash
gh_token=$(sed -n 's/^GITHUB_API_TOKEN=//p' /workspace/.env | tr -d ' ')
git remote set-url github "https://xplan2026:${gh_token}@github.com/xplan2026/yuleague-shanmen.git"
```

> **Token 认证要求**: 两个远程 URL 都必须使用 Token 认证，否则 push 会失败。

### 2. 分支分离策略（重要）

> **两个远程仓库对 `main` 分支的内容要求不同，必须使用分支分离**，不能共享同一个 `main` 分支：

| 远程 | 分支 | 内容要求 |
|------|------|---------|
| **cnb**（开发仓库） | `main` | **全量提交**，含 `.codebuddy/`，但排除 `.env*` 等敏感文件 |
| **github**（公开仓库） | `main`（由本地 `github-main` 推送） | **不含 `.codebuddy/`**，不含 `.env*` 等敏感文件 |

- 本地 `main` 分支：**始终含 `.codebuddy/`**（供 cnb 全量提交）
- 本地 `github-main` 分支：**始终不含 `.codebuddy/`**（供 GitHub 公开仓库）

> ⚠️ **`.codebuddy/` 目录是开发时使用的**（含 Skill、MCP 配置等敏感/开发配置），**绝不能提交到公开的 GitHub 仓库**。

### 3. 提交变更

**cnb（开发仓库）— 在 `main` 分支全量提交（排除敏感文件）**：

```bash
# 全量提交到 cnb，但排除 .env* 等敏感文件
git add -A -- . ':(exclude).env*'
git commit -m "<描述性 commit message>"
```

**github（公开仓库）— 在 `github-main` 分支提交（不含 `.codebuddy/`）**：

```bash
# 切换到 github-main 分支
git checkout github-main

# 合并 main 的变更，但不带 .codebuddy/（若 main 有 .codebuddy/ 变更，需排除）
git checkout main -- . ':(exclude).codebuddy'
git add -A -- . ':(exclude).codebuddy'
git commit -m "<描述性 commit message>"

# 切回 main 分支继续开发
git checkout main
```

如果用户未指定 commit message，根据变更内容自动生成。

### 4. 同步 github-main 并验证内容一致性（关键环节）

> ⚠️ **开发始终在 `main` 分支进行，`github-main` 分支不会自动更新**。若 `github-main` 落后于 `main`，直接推送会导致 GitHub 仓库内容缺失。因此推送前**必须**先验证 `main` 与 `github-main` 内容是否一致（除 `.codebuddy/` 外），不一致则先同步。

**4.1 验证内容一致性**（除 `.codebuddy/` 外）：

```bash
# 若 main 与 github-main 在排除 .codebuddy/ 后无任何差异，则内容一致（无输出即通过）
git diff --name-only main github-main -- . ':(exclude).codebuddy'
```

- **无输出（一致）**：直接进入第 5 步推送。
- **有输出（不一致）**：说明 `github-main` 落后于 `main`，需执行 4.2 同步后再推送。

**4.2 同步 github-main**（仅在 4.1 检测到不一致时执行）：

```bash
# 切换到 github-main 分支
git checkout github-main

# 用 main 的内容覆盖 github-main（排除 .codebuddy/，因为 GitHub 公开仓库不含它）
git checkout main -- . ':(exclude).codebuddy'

# 提交同步结果
git add -A -- . ':(exclude).codebuddy'
git commit -m "sync: 同步 main 到 github-main（排除 .codebuddy/）"

# 切回 main 分支继续开发
git checkout main
```

> 若 `github-main` 分支不存在，先基于 `main` 创建并移除 `.codebuddy/`：
> ```bash
> git checkout -b github-main main
> git rm -r --cached .codebuddy
> git commit -m "init: github-main（不含 .codebuddy/）"
> git checkout main
> ```

**4.3 再次验证**（同步后必须重跑 4.1，确认已一致）：

```bash
git diff --name-only main github-main -- . ':(exclude).codebuddy'   # 应无输出
```

### 5. 双推

```bash
# cnb 推送 main（含 .codebuddy/）
git push cnb main

# github 推送 github-main 分支到其 main（不含 .codebuddy/）
git push github github-main:main
```

### 6. 验证

确认两个远程推送均成功，并验证内容符合约束：

```bash
# cnb 应含 .codebuddy/ 且不含 .env
git ls-tree -r --name-only cnb/main | grep -c '^\.codebuddy/'   # 应 > 0
git ls-tree -r --name-only cnb/main | grep -E '(^|/)\.env'      # 应无输出

# github 应不含 .codebuddy/ 和 .env
git ls-tree -r --name-only github/main | grep -c '^\.codebuddy/'  # 应 = 0
git ls-tree -r --name-only github/main | grep -E '(^|/)\.env'     # 应无输出

# 双端内容一致性（除 .codebuddy/ 外）：
# 对比 github 的 main 与本地 main 排除 .codebuddy/ 后的差异，应无输出
git diff --name-only main github/main -- . ':(exclude).codebuddy'   # 应无输出
```

## 环境变量

| 变量 | 定义文件 | 用途 |
|------|---------|------|
| `GITHUB_API_TOKEN` | `.env` | GitHub push 认证 |
| `Token`（CNB） | `.env` | CNB push 认证（username=`cnb`） |
| CNB 仓库 URL | `.env` | CNB 地址：`https://cnb.cool/erhu-agent/ShanMen` |

## 注意事项

- **不要手动推送**: 始终通过本 Skill 双推，避免遗漏某一端
- **分支分离**: cnb 推送本地 `main`（含 `.codebuddy/`）；GitHub 推送本地 `github-main` 分支到其 `main`（不含 `.codebuddy/`）
- **推送前必须验证 github-main 与 main 一致**: 开发在 `main` 分支进行，`github-main` **不会自动更新**。推送 GitHub 前必须先执行第 4 步（`git diff --name-only main github-main -- . ':(exclude).codebuddy'` 应无输出），不一致则先同步，否则 GitHub 仓库会缺失 `main` 上的最新变更
- **`.codebuddy/` 不推 GitHub**: GitHub 仓库是公开的，`.codebuddy/` 目录（含 Skill、MCP 配置）为开发时使用，**绝不提交到 GitHub**
- **cnb 全量提交**: cnb 是开发仓库，需全量提交，但必须排除敏感文件（重点是 `.env*` 文件）
- **敏感文件历史清理**: 若历史中已存在 `.env` 等敏感文件，需用 `git filter-branch` 重写历史删除，并强制推送（破坏性操作，需用户确认）
- **Token 安全**: 两个 Token 仅在远程 URL 中使用，不在 commit message 或日志中暴露
