import * as blessed from "blessed";
import type { Widgets } from "blessed";
import type { ColorThemeColors } from "./colors";

/** 屏幕布局区域的引用集合 */
export interface LayoutRegions {
  header: Widgets.BoxElement;
  body: Widgets.BoxElement;
  footer: Widgets.BoxElement;
}

let _screen: Widgets.Screen | null = null;
let _regions: LayoutRegions | null = null;

/** 创建并返回全屏 blessed screen 实例（单例） */
export function createScreen(): Widgets.Screen {
  if (_screen) return _screen;

  _screen = blessed.screen({
    smartCSR: true,
    title: "WardSight",
    cursor: {
      artificial: true,
      shape: "line",
      blink: true,
      color: "white",
    } as any,
    dockBorders: true,
    fullUnicode: true,
    autoPadding: true,
    warnings: true,
  });

  return _screen;
}

/** 获取当前 screen 实例 */
export function getScreen(): Widgets.Screen {
  if (!_screen) throw new Error("Screen not created yet. Call createScreen() first.");
  return _screen;
}

/** 创建主界面布局区域：header（顶部摘要）/ body（中部主区）/ footer（底部状态栏） */
export function createLayout(): LayoutRegions {
  if (_regions) return _regions;

  const screen = getScreen();

  // ========== 顶部摘要区域（3 行高） ==========
  const header = blessed.box({
    parent: screen,
    top: 0,
    left: 0,
    width: "100%",
    height: 3,
    tags: true,
    style: {
      fg: "white",
      bg: "blue",
    },
  });

  // ========== 主体内容区域（自动填充剩余空间） ==========
  const body = blessed.box({
    parent: screen,
    top: 3,
    left: 0,
    width: "100%",
    height: "100%-4", // 减去 header(3) + footer(1)
    tags: true,
    style: {
      fg: "white",
      bg: "black",
    },
  });

  // ========== 底部状态栏（1 行高） ==========
  const footer = blessed.box({
    parent: screen,
    bottom: 0,
    left: 0,
    width: "100%",
    height: 1,
    tags: true,
    style: {
      fg: "white",
      bg: "black",
    },
    content: " {bold}WardSight{/bold} | ↑↓=导航 Tab=切换 Enter=详情 q=退出 ",
  });

  _regions = { header, body, footer };
  return _regions;
}

/** 获取当前布局区域引用 */
export function getLayout(): LayoutRegions {
  if (!_regions) throw new Error("Layout not created yet. Call createLayout() first.");
  return _regions;
}

/** 全屏重绘 */
export function render(): void {
  if (_screen) {
    _screen.render();
  }
}

/**
 * 应用主题到布局区域的背景色/前景色
 * 在切换主题时由 index.ts 调用
 */
export function applyTheme(theme: ColorThemeColors): void {
  if (!_regions) return;
  const { header, body, footer } = _regions;
  if (header.style) {
    header.style.fg = theme.headerFg;
    header.style.bg = theme.headerBg;
  }
  if (body.style) {
    body.style.fg = theme.bodyFg;
    body.style.bg = theme.bodyBg;
  }
  if (footer.style) {
    footer.style.fg = theme.footerFg;
    footer.style.bg = theme.footerBg;
  }
}

/** 销毁 screen 恢复终端 */
export function destroyScreen(): void {
  if (_screen) {
    _screen.destroy();
    _screen = null;
    _regions = null;
  }
}
