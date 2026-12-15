# npx skills 使用手册

**一句话**：`npx skills` 是 Vercel Labs 开源的 Skills CLI——一条命令把别人写好的 `SKILL.md` 从 GitHub 仓库或本地目录装进 Trae、Claude Code、Cursor、Codex 等 80 多个客户端的技能目录，并用 `skills-lock.json` 锁住版本。

**定位**：本文只讲 `npx skills` 这条命令怎么用。`SKILL.md` 本身怎么写，见 [Skill 开发手册](Skill%20开发手册.md) 和 [Trae SKILL 编写手册](Trae%20SKILL%20编写手册.md)；通用 npx 用法见文末附录。

## 一、它解决什么问题

装一个外部 skill，以前要手动 clone 仓库、找到 `SKILL.md` 所在目录、再拷进 `.trae/skills/`，更新时重复一遍。`npx skills` 把它变成一条命令：

```bash
npx skills add vercel-labs/agent-skills --skill web-design-guidelines -a trae-cn -y
```

类比关系：

| 场景 | 对应命令 |
|------|----------|
| 装依赖 | `npm install` |
| 装外部技能包 | `npx skills add` |
| 锁版本 | `package-lock.json` ↔ `skills-lock.json` |
| 按锁恢复 | `npm ci` ↔ `npx skills install` |

技能目录（技能市场）在 https://skills.sh/ ，收录的是公开仓库里的 skill，没有中心化注册流程。

## 二、前置条件

| 条件 | 要求 | 本机情况 |
|------|------|----------|
| Node.js | **≥ 22.20**（`skills@1.11.0` 的 `engines` 写死） | v20.19.5，**不满足**，会报 `EBADENGINE` 警告 |
| npm / npx | 随 Node 自带 | npm 10.8.2，可用 |
| 网络 | 能访问 GitHub / git 仓库 | 按需自备代理 |
| 目标客户端 | 装了 Trae 等客户端时自动检测；没检测到会弹交互选择 | 本仓库用 Trae CN |

Node 版本不够时的实际表现（本机实测）：

```text
npm warn EBADENGINE Unsupported engine { package: 'skills@1.11.0', required: { node: '>=22.20.0' }, current: { node: 'v20.19.5' } }
1.11.0
```

`--version` 这类简单命令仍能输出，但 `add`、`sync` 等实际功能不保证可用。**先升 Node 到 22.20 以上再用**：

```powershell
# 方式一：nvm-windows 切版本
nvm install 22.20.0
nvm use 22.20.0

# 方式二：直接下 LTS 安装包覆盖
# https://nodejs.org/zh-cn/download
node --version    # 确认输出 v22.20.0 或更高
```

## 三、装到哪：agent id 与目录

`-a` 后面跟的是 **agent id**，不是产品全名。常用几个：

| 客户端 | agent id | 项目级目录 | 全局目录（`-g`） |
|--------|----------|-----------|------------------|
| Trae CN（本仓库用的） | `trae-cn` | `.trae/skills/` | `~/.trae-cn/skills/` |
| Trae | `trae` | `.trae/skills/` | `~/.trae/skills/` |
| Claude Code | `claude-code` | `.claude/skills/` | `~/.claude/skills/` |
| Cursor | `cursor` | `.agents/skills/` | `~/.cursor/skills/` |
| Codex | `codex` | `.agents/skills/` | `~/.agents/skills/` |
| Gemini CLI | `gemini-cli` | `.agents/skills/` | `~/.gemini/skills/` |
| GitHub Copilot | `github-copilot` | `.agents/skills/` | `~/.copilot/skills/` |
| OpenCode | `opencode` | `.agents/skills/` | `~/.config/opencode/skills/` |

完整清单（80+ 个）见官方 [Supported agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)。

两个作用域的区别：

| 作用域 | 写法 | 路径 | 适合 |
|--------|------|------|------|
| 项目级（默认） | 不加 `-g` | `./.trae/skills/` | 随仓库提交，团队共享 |
| 全局 | 加 `-g` | `~/.trae-cn/skills/` | 所有项目都能用，个人偏好类技能 |

安装时默认用**符号链接**指向一份规范副本（便于统一更新）；Windows 或权限受限环境加 `--copy` 改成复制文件。

## 四、命令总表

| 命令 | 作用 |
|------|------|
| `npx skills add <source>` | 从 git 仓库、URL 或本地目录安装 skill |
| `npx skills find [关键词]` | 交互式搜索或按关键词搜 skills.sh |
| `npx skills list` / `ls` | 列出已安装的 skill（`-g` 看全局，`-a` 按客户端过滤，`--json` 出机器可读结果） |
| `npx skills use <source>@<skill>` | 不安装，直接生成一个 skill 的提示词；加 `--agent` 会拉起对应客户端 |
| `npx skills check` | 只检查有没有更新 / 本地改动，不重装 |
| `npx skills update [skill...]` | 更新已装 skill |
| `npx skills remove [skill...]` | 卸载（别名 `rm`） |
| `npx skills init [名字]` | 生成一个 `SKILL.md` 模板 |
| `npx skills install` | 按 `skills-lock.json` 恢复项目技能 |
| `npx skills sync` | 把 npm 依赖包里自带的 skill 同步进来 |
| `npx skills config` | 查看 / 修改 / 校验 YAML 配置 |

## 五、`add` 的源格式

```bash
# 1. GitHub 简写：owner/repo
npx skills add vercel-labs/agent-skills

# 2. 锁到某个 tag 或 commit
npx skills add owner/repo@v1.2.3 --skill my-skill

# 3. 完整 URL（GitHub / GitLab / Azure Repos / 任意 git 地址）
npx skills add https://github.com/vercel-labs/agent-skills
npx skills add git@github.com:vercel-labs/agent-skills.git

# 4. 直接指向仓库里的某一个 skill
npx skills add https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines

# 5. 本地目录（自己写好的 skill 想批量装到多个客户端时很好用）
npx skills add ./my-local-skills

# 6. 发布 /.well-known/agent-skills/index.json 的站点
npx skills add example.com
```

私有仓库不用额外参数：CLI 会复用你已配置的 Git 凭据 / SSH / `gh` 登录；也可以显式给 `GITHUB_TOKEN`。

## 六、`add` 常用选项

| 选项 | 作用 |
|------|------|
| `-a, --agent <id...>` | 装到指定客户端，可写多个；`'*'` 表示全部 |
| `-s, --skill <名字...>` | 只装这些 skill，支持 glob；`'*'` 表示全部 |
| `-l, --list` | 只列出仓库里有哪些 skill，不安装 |
| `-g, --global` | 装到用户目录，而不是当前项目 |
| `--all` | 全部 skill 装到全部客户端，且不询问 |
| `--exclude <名字...>` | 排除指定 skill（与 `--skill` / `--all` 配合） |
| `-y, --yes` | 跳过所有确认，适合 CI |
| `--copy` | 复制文件而不是建符号链接 |
| `--rename <新名>` | 装成另一个名字，解决同名 skill 互相覆盖 |
| `--gitignore` | 把项目级安装目录写进 `.gitignore` |
| `--bypass-audit` | 跳过 skills.sh 的安全审计提示（不推荐） |
| `-q, --quiet` | 少打印信息 |
| `--json` | 输出 JSON，便于脚本处理 |

## 七、装到 Trae CN 的实操

下面是给本仓库用的完整流程，命令可直接复制。

```bash
# 1. 先看仓库里有哪些 skill，确认名字
npx skills add vercel-labs/agent-skills --list

# 2. 装一个指定 skill 到 Trae CN（项目级，进 .trae/skills/）
npx skills add vercel-labs/agent-skills --skill web-design-guidelines -a trae-cn -y

# 3. 或装到全局，所有项目可用
npx skills add vercel-labs/agent-skills --skill web-design-guidelines -a trae-cn -g -y

# 4. 确认装好了
npx skills list -a trae-cn

# 5. 装完重启 Trae，技能才会被重新扫描
```

安装完成后项目里会多出两样东西：

| 产物 | 作用 |
|------|------|
| `.trae/skills/<skill 名>/SKILL.md` | 技能本体（符号链接或副本，取决于是否加 `--copy`） |
| `skills-lock.json` | 记录来源仓库、commit、内容哈希，用于恢复和检测改动 |

> 本仓库现有的 `.trae/skills/editor-ainote`、`update-docs` 是手写的，**不需要**用 `npx skills` 管理。只有想引入外部技能时才用它。

## 八、锁文件与团队协作

`skills-lock.json`（v2）每条记录都带 `source`、`commit` 和 `computedHash`：

```bash
# 别人拉下仓库以后，按锁文件恢复一模一样的技能版本
npx skills install

# CI 里要求锁文件与磁盘内容完全一致，有偏差就失败
npx skills install --frozen-lockfile

# 检查有没有可更新 / 有没有人手动改过
npx skills check          # 有更新或本地改动时退出码为 1，可直接卡 CI
```

日常维护：

```bash
# 更新所有已装技能（交互选择项目级 / 全局）
npx skills update

# 只更新指定技能、只更新项目级、跳过询问
npx skills update my-skill -p -y

# 顺手把上游新增的技能也装上
npx skills update -p -y --discover

# 清理上游已删除、且本地没改过的项目级技能
npx skills update -p -y --prune
```

`list` 会给每个技能标状态：`tracked`（与锁一致）、`modified`（本地改过）、`untracked`（不归锁管理）、`missing`（锁里有、磁盘上没了）。

## 九、安全：装之前先看

skill 里的 `scripts/` 是可以直接执行命令的，等价于装一个能跑代码的依赖。三条底线：

1. **装前读一遍 `SKILL.md`**，尤其是 `scripts/` 目录里有什么。
2. 公开 GitHub 仓库的技能，`add` / `update` 前会查 skills.sh 的安全审计，中风险以上会列出问题并让你确认；`--bypass-audit` 是关掉这道检查，别习惯性加。
3. 锁到具体 tag 或 commit（`owner/repo@v1.2.3`），`update` 前先 `check` 看差异。

> CLI 默认上报匿名使用统计；设 `DISABLE_TELEMETRY=1` 或 `DO_NOT_TRACK=1` 可关闭，同时也会跳过安全审计请求。

## 十、常见问题

**`EBADENGINE Unsupported engine`**

Node 版本低于 22.20。升级 Node，或用 nvm 切到 22.20+，见第二节。

**`-a trae` 和 `-a trae-cn` 该用哪个**

国内版客户端用 `trae-cn`：全局目录落在 `~/.trae-cn/skills/`，和本项目使用的 `.trae` 结构一致。国际版才用 `trae`。

**装完技能没被触发**

先确认目录位置对不对（`.trae/skills/<名字>/SKILL.md`，注意是 `SKILL.md` 不是 `skill.md`），再重启客户端。触发不准是 `description` 写得不够具体，改法见 [Skill 开发手册](Skill%20开发手册.md) 第三节。

**Windows 上装完目录是空的 / 报符号链接权限错误**

加 `--copy`，改复制文件：

```bash
npx skills add vercel-labs/agent-skills --skill web-design-guidelines -a trae-cn --copy -y
```

**两个仓库有同名技能，后装的把先装的覆盖了**

用 `--rename` 装成新名字：

```bash
npx skills add owner/repo --skill shadcn --rename json-render-shadcn
```

**`remove --all` 会把我手写的 skill 也删掉吗**

不会。`--all` 和 `--skill '*'` 只删锁文件里记录过的技能，手写且未被锁管理的目录会被跳过并提示；要删手写技能得显式写名字。

**想把自研 skill 发布出去**

没有 publish 命令。把 skill 放进一个公开 git 仓库（推荐附 README 和许可证），别人用 `npx skills add owner/repo` 装上后，skills.sh 通过安装遥测自动收录。

## 十一、一条经验

`npx skills` 是「技能层的 npm」，但**它只负责搬运，不负责质量**。团队里把 `skills-lock.json` 提交进仓库、用 `skills install --frozen-lockfile` 保证大家装的是同一版；引入新技能时先 `--list` 看清单、再 `--skill` 精确点名，别一上来就 `--all`。

## 附录：npx 本身

`npx` 是 npm 自带的临时执行器，npm 7 以后等价于 `npm exec`，装 Node.js 就自带，无需单独安装：

```powershell
npx --version    # 输出的是 npm 版本号，npx 没有独立版本号
```

本文所有命令都靠它「先下载 `skills` 包再执行」，只用记住三点：

- `-y`：包不存在时直接装，不询问（CI / 编辑器子进程必备）
- `-p <包>`：包名与命令名不一致时用
- `--`：让后面的参数原样传给被执行的命令

## 参考

- [Skills CLI 仓库](https://github.com/vercel-labs/skills) / [命令手册](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) / [支持的客户端](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)
- [skills.sh 技能目录](https://skills.sh/) / [Agent Skills 规范](https://agentskills.io/)
- [Vercel 官方指南：Agent Skills 的创建、安装与分享](https://vercel.com/kb/guide/agent-skills-creating-installing-and-sharing-reusable-agent-context)
- 本机核对：`skills@1.11.0`、要求 `node >= 22.20.0`、本机 Node `v20.19.5`（会报 EBADENGINE）、npm `10.8.2`
