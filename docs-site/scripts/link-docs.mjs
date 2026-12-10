/**
 * 建立 docs -> ../AiNote 的目录联接（junction）
 *
 * 为什么需要：VitePress 站点根在 docs-site/，而文档源在上一级 AiNote/。
 * md 文件必须位于站点根内，Vite 才能正常解析它们引用的依赖，
 * 所以这里用目录联接把 AiNote「挂」进站点目录，而不是复制文件。
 * Windows 下 junction 不需要管理员权限；其他系统退化为普通符号链接。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const linkPath = path.join(siteRoot, 'docs')
const target = path.resolve(siteRoot, '../AiNote')

if (fs.existsSync(linkPath)) {
  console.log(`[link-docs] 已存在，跳过：${linkPath}`)
} else {
  fs.symlinkSync(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
  console.log(`[link-docs] 已创建联接：${linkPath} -> ${target}`)
}
