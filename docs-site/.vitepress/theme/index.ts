/**
 * 自定义主题入口
 * 沿用 VitePress 默认主题，额外挂载 mermaid 图表的缩放 / 全屏操作栏
 */
import DefaultTheme from 'vitepress/theme'
import './custom.css'
import { setupMermaidZoom } from './mermaid-zoom'

export default {
  extends: DefaultTheme,
  enhanceApp() {
    setupMermaidZoom()
  },
}
