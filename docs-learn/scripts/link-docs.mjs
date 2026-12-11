/**
 * 建立 docs -> ../learning/0.plan 的目录联接（junction）
 *
 * 学习计划放在仓库的 learning/0.plan/ 里，站点根在 docs-learn/。
 * md 必须位于站点根内，Vite 才能解析它们引用的依赖，所以用目录联接
 * 把计划目录「挂」进站点，而不是复制文件。
 * Windows 下 junction 不需要管理员权限；其他系统退化为普通符号链接。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const linkPath = path.join(siteRoot, 'docs')
const target = path.resolve(siteRoot, '../learning/0.plan')

if (fs.existsSync(linkPath)) {
  console.log(`[link-docs] 已存在，跳过：${linkPath}`)
} else {
  fs.symlinkSync(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
  console.log(`[link-docs] 已创建联接：${linkPath} -> ${target}`)
}
