import type { SeverityLevel, AlertSeverity } from "../types";

// ==================== 颜色映射常量 ====================

/** 患者严重度 → 颜色名称（供 blessed tag 使用） */
export const SEVERITY_COLORS: Record<SeverityLevel, string> = {
  critical: "red",
  warning: "yellow",
  observation: "cyan",
  normal: "green",
};

/** 患者严重度 → 中文标签 */
export const SEVERITY_LABELS: Record<SeverityLevel, string> = {
  critical: "危急",
  warning: "警告",
  observation: "观察",
  normal: "正常",
};

/** 空床颜色 */
export const EMPTY_BED_COLOR = "gray";

/** 告警级别 → 颜色名称 */
export const ALERT_SEVERITY_COLORS: Record<AlertSeverity, string> = {
  critical: "red",
  warning: "yellow",
  info: "white",
};

/** 告警级别 → 短标签 */
export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  critical: "CRIT",
  warning: "WARN",
  info: "INFO",
};

/** 正常/异常状态颜色 */
export const NORMAL_COLOR = "green";
export const ABNORMAL_COLOR = "red";

/** 高亮与选中 */
export const HIGHLIGHT_STYLE = "inverse";
export const FOCUS_BORDER_COLOR = "yellow";

// ==================== 夜间模式颜色表 ====================

/** 夜间模式下调低饱和度的严重度颜色 */
export const NIGHT_SEVERITY_COLORS: Record<SeverityLevel, string> = {
  critical: "#cc4444",
  warning: "#bb9922",
  observation: "#448888",
  normal: "#44aa44",
};

export const NIGHT_ALERT_SEVERITY_COLORS: Record<AlertSeverity, string> = {
  critical: "#cc4444",
  warning: "#bb9922",
  info: "#aaaaaa",
};

export const NIGHT_EMPTY_BED_COLOR = "#555555";
export const NIGHT_NORMAL_COLOR = "#44aa44";
export const NIGHT_ABNORMAL_COLOR = "#cc4444";
export const NIGHT_FOCUS_BORDER_COLOR = "#bb9922";

// ==================== 综合主题接口 ====================

export interface ColorThemeColors {
  severity: Record<SeverityLevel, string>;
  alert: Record<AlertSeverity, string>;
  emptyBed: string;
  normal: string;
  abnormal: string;
  focusBorder: string;
  /** 头部栏背景色（日间: blue, 夜间: 暗色） */
  headerBg: string;
  /** 主体区背景色 */
  bodyBg: string;
  /** 底部栏背景色 */
  footerBg: string;
  /** 头部栏前景色 */
  headerFg: string;
  /** 主体区前景色 */
  bodyFg: string;
  /** 底部栏前景色 */
  footerFg: string;
}

/** 日间主题（默认） */
export const DAY_THEME: ColorThemeColors = {
  severity: SEVERITY_COLORS,
  alert: ALERT_SEVERITY_COLORS,
  emptyBed: EMPTY_BED_COLOR,
  normal: NORMAL_COLOR,
  abnormal: ABNORMAL_COLOR,
  focusBorder: FOCUS_BORDER_COLOR,
  headerBg: "blue",
  bodyBg: "black",
  footerBg: "black",
  headerFg: "white",
  bodyFg: "white",
  footerFg: "white",
};

/** 夜间主题——降低整体亮度，严重度颜色保留但降低饱和度 */
export const NIGHT_THEME: ColorThemeColors = {
  severity: NIGHT_SEVERITY_COLORS,
  alert: NIGHT_ALERT_SEVERITY_COLORS,
  emptyBed: NIGHT_EMPTY_BED_COLOR,
  normal: NIGHT_NORMAL_COLOR,
  abnormal: NIGHT_ABNORMAL_COLOR,
  focusBorder: NIGHT_FOCUS_BORDER_COLOR,
  headerBg: "#0d1117",
  bodyBg: "#0a0e14",
  footerBg: "#0d1117",
  headerFg: "#c9d1d9",
  bodyFg: "#c9d1d9",
  footerFg: "#c9d1d9",
};

/** 当前激活的主题（初始为日间，通过 setColorTheme 切换） */
let currentTheme: ColorThemeColors = DAY_THEME;

/** 获取当前主题 */
export function getColorTheme(): ColorThemeColors {
  return currentTheme;
}

/** 设置当前主题 */
export function setColorTheme(theme: ColorThemeColors): void {
  currentTheme = theme;
}

// ==================== 辅助函数 ====================

/**
 * 生成 blessed 前景色 tag
 * 例：fg("red") → "{red-fg}"
 */
export function fg(color: string): string {
  return `{${color}-fg}`;
}

/**
 * 生成 blessed 前景色 close tag
 * 例：fgClose("red") → "{/red-fg}"
 */
export function fgClose(color: string): string {
  return `{/${color}-fg}`;
}

/**
 * 生成带颜色的文本段落（open + content + close）
 * 例：colorize("危急", "red") → "{red-fg}危急{/red-fg}"
 */
export function colorize(text: string, color: string): string {
  return `${fg(color)}${text}${fgClose(color)}`;
}

/**
 * 根据严重度生成带颜色的严重度标记（用于患者列表）
 * 例：severityBadge("critical") → "{red-fg}●危{/red-fg}"
 */
export function severityBadge(severity: SeverityLevel): string {
  const color = currentTheme.severity[severity];
  const label = SEVERITY_LABELS[severity];
  const icon = severity === "critical" ? "●" :
    severity === "warning" ? "●" :
    severity === "observation" ? "●" : "●";
  return colorize(`${icon}${label}`, color);
}

/**
 * 生成告警级别的带颜色 short tag
 * 例：alertSeverityTag("critical") → "{red-fg}{blink}CRIT{/blink}{/red-fg}"
 */
export function alertSeverityTag(severity: AlertSeverity): { open: string; close: string; label: string } {
  const color = currentTheme.alert[severity];
  const label = ALERT_SEVERITY_LABELS[severity];
  const blink = severity === "critical" ? "{blink}" : "";
  const blinkClose = severity === "critical" ? "{/blink}" : "";
  return {
    open: `${fg(color)}${blink}`,
    close: `${blinkClose}${fgClose(color)}`,
    label,
  };
}

/**
 * 根据严重度返回床位块的 blessed tag 标签内容
 * 返回 {open, close}，用于包裹床位 ID
 */
export function bedTag(severity: SeverityLevel | "empty"): { tag: string; name: string } {
  if (severity === "empty") {
    return { tag: `{${currentTheme.emptyBed}-fg}`, name: currentTheme.emptyBed };
  }
  const color = currentTheme.severity[severity];
  return { tag: `{${color}-fg}`, name: color };
}

/**
 * 包装选中高亮
 */
export function highlightWrap(text: string): string {
  return `{${HIGHLIGHT_STYLE}}${text}{/${HIGHLIGHT_STYLE}}`;
}

/**
 * 生成带高亮的选中行
 */
export function highlightIf(text: string, selected: boolean): string {
  return selected ? highlightWrap(text) : text;
}
