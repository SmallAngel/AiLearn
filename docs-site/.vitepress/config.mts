/**
 * AiNote 文档站配置（VitePress）
 *
 * 关键点：
 * - srcDir 直接指向 ../AiNote，文档不复制、不搬移，改完 md 刷新即可看到
 * - 侧边栏在构建时扫描 AiNote 目录自动生成，新增 md 无需改这里
 * - README.md 重写成 index.md，作为站点首页
 * - withMermaid 让 md 中的 ```mermaid 代码块渲染成流程图 / 时序图
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

/** 当前文件所在目录：docs-site/.vitepress */
const HERE = path.dirname(fileURLToPath(import.meta.url))
/** 文档源目录：docs 是指向仓库根 AiNote 的目录联接（junction），由 pnpm run link 创建 */
const NOTE_DIR = path.resolve(HERE, '../docs')

interface SidebarItem {
  text: string
  link?: string
  items?: SidebarItem[]
  collapsed?: boolean
}

/** 中文 + 数字的自然排序：2.xx 排在 10.xx 前面 */
function naturalSort(a: string, b: string): number {
  return a.localeCompare(b, 'zh-CN', { numeric: true })
}

/** md 绝对路径 → 站内路由，如 /3.RAG/2.文档解析与分块 */
function toRoute(absPath: string): string {
  const rel = path.relative(NOTE_DIR, absPath).split(path.sep).join('/')
  if (rel === 'README.md') return '/' // 已通过 rewrites 变成首页
  return `/${encodeURI(rel.replace(/\.md$/, ''))}`
}

/** 文件名 → 侧边栏文字，去掉 .md */
function toTitle(fileName: string): string {
  return fileName.replace(/\.md$/, '')
}

/** 递归扫描一个目录，生成折叠分组 */
function scanDir(dir: string, groupName: string, depth: number): SidebarItem {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.') && e.name !== 'assets')
    .sort((a, b) => {
      // 文件在前、子目录在后，同类型按名称自然排序
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? 1 : -1
      return naturalSort(a.name, b.name)
    })

  const items: SidebarItem[] = []

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const sub = scanDir(path.join(dir, entry.name), entry.name, depth + 1)
      if (sub.items && sub.items.length > 0) items.push(sub) // 空目录（如 6.工程化部署）不显示
    } else if (entry.name.endsWith('.md')) {
      items.push({ text: toTitle(entry.name), link: toRoute(path.join(dir, entry.name)) })
    }
  }

  return { text: groupName, items, collapsed: depth > 0 }
}

function buildSidebar(): SidebarItem[] {
  const sidebar: SidebarItem[] = [{ text: '首页（索引）', link: '/' }]

  const topDirs = fs
    .readdirSync(NOTE_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'assets')
    .sort((a, b) => naturalSort(a.name, b.name))

  for (const dir of topDirs) {
    const group = scanDir(path.join(NOTE_DIR, dir.name), dir.name, 0)
    if (group.items && group.items.length > 0) sidebar.push(group)
  }

  return sidebar
}

export default withMermaid(
  defineConfig({
    srcDir: './docs',
    lang: 'zh-CN',
    title: 'AiNote',
    description: 'LLM 应用 / Agent 开发学习笔记',
    // README.md 才能当首页
    rewrites: { 'README.md': 'index.md' },
    // 死链检查保持开启：md 里的相对链接必须指向真实文件
    ignoreDeadLinks: false,

    markdown: {
      // 代码高亮：明暗都用 VS Code 配色（Light+ / Dark+），保证两套主题观感一致
      theme: { light: 'light-plus', dark: 'dark-plus' },
    },

    // mermaid 运行时配置：跟随站点明暗主题
    mermaid: {
      theme: 'default',
    },

    vite: {
      resolve: {
        // docs 是指向 ../AiNote 的目录联接；保留联接路径而非真实路径，
        // 这样 md 的相对引用能从 docs-site/node_modules 解析到依赖
        preserveSymlinks: true,
      },
      optimizeDeps: {
        // mermaid 是 ESM + 嵌套 chunk，且依赖 fastdom 这类 CJS 包；
        // 显式预构建，避免 dev 下 "does not provide an export named 'default'"
        include: ['mermaid', 'fastdom'],
      },
      server: {
        // 允许读取仓库根，md 里的图片在 ../AiNote 之外也能加载
        fs: { allow: [path.resolve(HERE, '../..')] },
      },
    },

    themeConfig: {
      nav: [{ text: '首页', link: '/' }],
      sidebar: buildSidebar(),
      outline: { level: [2, 3], label: '本页目录' },
      outlineTitle: '本页目录',
      docFooter: { prev: '上一篇', next: '下一篇' },
      returnToTopLabel: '回到顶部',
      sidebarMenuLabel: '文档目录',
      darkModeSwitchLabel: '主题',
      lightModeSwitchTitle: '切换到浅色模式',
      darkModeSwitchTitle: '切换到深色模式',
      lastUpdated: { text: '最后更新' },
      search: {
        provider: 'local',
        options: {
          translations: {
            button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
            modal: {
              noResultsText: '没有找到结果',
              resetButtonTitle: '清除查询',
              footer: {
                selectText: '选择',
                navigateText: '切换',
                closeText: '关闭',
              },
            },
          },
        },
      },
    },
  })
)
