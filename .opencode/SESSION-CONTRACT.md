# Guushu 会话硬规则

以下规则每次会话强制生效，不依赖 skill description 触发。

## 任务收尾（强制输出契约）

每次任务完成，在最终回复的同一条消息里，按 `skill-harvest` 流程做三问筛选
（可复用序列 / 踩坑 / 已加载 skill 漂移），先查 `.opencode/skills/` 与
`~/.config/opencode/skills/`，给出「新建 / 更新 / 不入库」建议及位置理由，
并**只给方案、不落盘**，等用户确认后才写文件。

最终回复的最后一行必须是：

```
skill-harvest: 新建 <name> | 更新 <name> | 不入库（一句话原因） + 位置理由
```

纯查询 / 解释类对话免；确实无可沉淀也必须输出 `不入库（原因）`，不许沉默。

## Git 工作流

严禁在 `main` 上直接 commit 或 push。所有改动先同步 `main`，再建 feature 分支，
通过 PR 合并；`git push origin main` / force-push 一律禁止。
`gh` 须使用本仓库 pinned 的 `HowardZlh` 账号（`git config gh.configDir`），
执行前用 `gh api user -q .login` 确认。

## 构建与测试

一律用 `python3 build.py`（本机无 `python`），并确认出现
`Built site -> ... (N posts)` 后再跑 `node test/run-all.js` 或
`node test/run-build.js`，避免拿旧 `_site/` 假通过。

## 写作与配图

涉及文章 / 文案写作或改写时，先加载对应 `de-ai-copy-zh` / `de-ai-copy-en`
与项目 skill `guushu-article-rewrite`；涉及配图时加载 `splash-images`。
