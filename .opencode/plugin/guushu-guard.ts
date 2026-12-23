import type { Plugin } from "@opencode-ai/plugin"
import { execFileSync } from "node:child_process"

/**
 * Guushu 项目守卫插件：
 *
 * 1. System prompt 注入 .opencode/SESSION-CONTRACT.md 的硬规则摘要，
 *    保证「任务收尾 skill-harvest 输出契约」每轮必带，不依赖 description 触发。
 * 2. 在 shell / bash 工具执行前检查当前分支：禁止在 main 上执行任何
 *    git commit / git push（AGENTS.md 的硬规则），用代码兜底而非只靠提示词。
 *
 * 只导出插件本身：opencode 会把每个导出函数都当插件调用，辅助函数一旦 export
 * 就会被误调用并导致插件加载失败。
 */

const CONTRACT = `<system-reminder>
Guushu 会话硬规则（项目级，强制）：
- 每次任务收尾最终回复的最后一行必须是：
  "skill-harvest: 新建 <name> | 更新 <name> | 不入库（一句话原因）" + 位置理由；
  按 skill-harvest 三问筛选，只给方案不落盘，等用户确认。纯查询/解释免。
- 严禁在 main 上 commit / push；先同步 main、建 feature 分支、走 PR。
- 构建用 python3 build.py，确认 "Built site -> ... (N posts)" 后再跑测试。
- 写作/改文案前先加载 de-ai-copy-zh/en 与 guushu-article-rewrite；配图加载 splash-images。
完整规则见 .opencode/SESSION-CONTRACT.md。
</system-reminder>`

const DANGEROUS_GIT = /(^|[;&|]\s*)git\s+(commit|push)\b/

function currentBranch(root: string): string | null {
  try {
    return execFileSync("git", ["branch", "--show-current"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim() || null
  } catch {
    return null
  }
}

function splitCommands(command: string): string[] {
  // 按 shell 命令分隔符与换行切分，保留引号内的内容不拆分（粗粒度即可覆盖常规用法）
  return command.split(/(?:;|&&|\|\||\n|\|(?!\|))/).map((s) => s.trim())
}

function isBlocked(command: string, root: string): string | null {
  if (!DANGEROUS_GIT.test(command)) return null
  const branch = currentBranch(root)
  if (branch !== "main") return null
  // 逐条确认命中确实落在 git commit/push 上，避免误伤 echo "git commit" 之类
  for (const part of splitCommands(command)) {
    if (/(^|[;&|]\s*)git\s+(commit|push)\b/.test(part)) {
      return (
        `guushu-guard: 当前分支为 main，禁止执行 \`${part}\`。` +
        `请先 git checkout main && git pull origin main，再建 feature 分支并通过 PR 合并（AGENTS.md）。`
      )
    }
  }
  return null
}

export const GuushuGuard: Plugin = async ({ worktree, directory }) => {
  const root = worktree && worktree !== "/" ? worktree : directory
  return {
    "experimental.chat.system.transform": async (_input, output) => {
      output.system.push(CONTRACT)
    },
    "tool.execute.before": async (input, output) => {
      if (input.tool !== "bash" && input.tool !== "shell") return
      const command = typeof output.args?.command === "string" ? output.args.command : ""
      if (!command) return
      const reason = isBlocked(command, root)
      if (reason) throw new Error(reason)
    },
  }
}
