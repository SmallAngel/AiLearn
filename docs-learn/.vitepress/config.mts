/**
 * 学习计划文档站配置（VitePress）
 *
 * 与 docs-site 共用一套主题，但只加载 learning/0.plan/：
 * - srcDir 指向 docs（目录联接 -> ../learning/0.plan），文档原地不动
 * - 侧边栏按目录自动扫描：阶段计划、周资料、进度表都会列出来
 * - README.md 重写成 index.md，作为站点首页
 * - ignoreDeadLinks 只放行以 ../ 开头的相对链接：它们指向站点外的
 *   代码目录（../stageN/）和 AiNote（../../AiNote/），本地 IDE 能跳转，
 *   在网页里没有对应页面
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

/** 当前文件所在目录：docs-learn/.vitepress */
const HERE = path.dirname(fileURLToPath(import.meta.url))
/** 文档源目录：docs 是指向 ../learning/0.plan 的目录联接，由 npm run link 创建 */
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

/** md 绝对路径 → 站内路由，如 /1.阶段0-全局路线与最小调用 */
function toRoute(absPath: string): string {
  const rel = path.relative(NOTE_DIR, absPath).split(path.sep).join('/')
  if (rel === 'README.md') return '/' // 已通过 rewrites 变成首页
  return `/${encodeURI(rel.replace(/\.md$/, ''))}`
}

/** 文件名 → 侧边栏文字，去掉 .md */
function toTitle(fileName: string): string {
  return fileName.replace(/\.md$/, '')
}

/** 递归扫描目录，生成折叠分组 */
function scanDir(dir: string, groupName: string, depth: number): SidebarItem {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.'))
    .sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? 1 : -1
      return naturalSort(a.name, b.name)
    })

  const items: SidebarItem[] = []
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const sub = scanDir(path.join(dir, entry.name), entry.name, depth + 1)
      if (sub.items && sub.items.length > 0) items.push(sub)
    } else if (entry.name.endsWith('.md')) {
      items.push({ text: toTitle(entry.name), link: toRoute(path.join(dir, entry.name)) })
    }
  }

  return { text: groupName, items, collapsed: depth > 0 }
}

function buildSidebar(): SidebarItem[] {
  const sidebar: SidebarItem[] = [{ text: '首页（索引）', link: '/' }]
  const root = scanDir(NOTE_DIR, '', 0)

  // 根目录的文件直接平铺，阶段目录作为折叠分组排在后面
  for (const item of root.items ?? []) {
    sidebar.push({ ...item, collapsed: true })
  }
  return sidebar
}

export default withMermaid(
  defineConfig({
    srcDir: './docs',
    lang: 'zh-CN',
    title: '学习计划',
    description: 'LLM 应用 / Agent 开发 12 周学习路线',
    // README.md 才能当首页
    rewrites: { 'README.md': 'index.md' },
    // 只放行站点外的相对链接（../stageN/、../../AiNote/），其余照常检查死链
    ignoreDeadLinks: [/\.\.\//],

    markdown: {
      theme: { light: 'light-plus', dark: 'dark-plus' },
    },

    mermaid: {
      theme: 'default',
    },

    vite: {
      resolve: {
        // docs 是指向 ../learning/0.plan 的目录联接，保留联接路径
        preserveSymlinks: true,
      },
      optimizeDeps: {
        include: ['mermaid', 'fastdom'],
      },
      server: {
        // 主题复用 docs-site/.vitepress/theme，图片也可能在站点根之外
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
            button: { buttonText: '搜索计划', buttonAriaLabel: '搜索计划' },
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
