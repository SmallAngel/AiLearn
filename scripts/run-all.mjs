// 并行启动 docs-site 与 docs-learn 两个 VitePress dev server
// 每个站点的日志带前缀标签，方便在终端里区分各自的 Local 地址
import { spawn } from 'node:child_process'

const sites = [
  { name: 'docs-site', cwd: 'docs-site', color: '\x1b[36m' }, // 青色
  { name: 'docs-learn', cwd: 'docs-learn', color: '\x1b[35m' }, // 紫色
]

const reset = '\x1b[0m'
const children = []

for (const site of sites) {
  const isWin = process.platform === 'win32'
  const cmd = isWin ? 'npm.cmd' : 'npm'
  const child = spawn(cmd, ['run', 'dev'], {
    cwd: site.cwd,
    env: { ...process.env, FORCE_COLOR: '1' },
    shell: isWin, // Windows 下 spawn npm.cmd 需要 shell:true，否则抛 EINVAL
  })

  const prefix = `${site.color}[${site.name}]${reset}`

  child.stdout.on('data', (buf) => {
    for (const line of buf.toString().split(/\r?\n/)) {
      if (line.trim()) process.stdout.write(`${prefix} ${line}\n`)
    }
  })

  child.stderr.on('data', (buf) => {
    for (const line of buf.toString().split(/\r?\n/)) {
      if (line.trim()) process.stderr.write(`${prefix} ${line}\n`)
    }
  })

  child.on('exit', (code) => {
    console.log(`${prefix} 进程退出，退出码 ${code}`)
    shutdownAll()
  })

  children.push(child)
}

// 任一个站点退出时，把另一个也关掉，避免留下孤儿进程
function shutdownAll() {
  for (const child of children) {
    if (child.exitCode === null && !child.killed) {
      child.kill()
    }
  }
  process.exit(1)
}

// Ctrl+C 时把两个子进程一起带走
process.on('SIGINT', () => {
  for (const child of children) {
    child.kill()
  }
  process.exit(0)
})
