import type { SeverityLevel } from "../types";

/** 过滤模式 */
export type FilterMode = "all" | "critical" | "warning" | "observation" | "normal";

/** 各过滤模式对应的严重度集合 */
const FILTER_SEVERITY_MAP: Record<FilterMode, SeverityLevel[]> = {
  all: ["normal", "observation", "warning", "critical"],
  critical: ["critical"],
  warning: ["warning"],
  observation: ["observation"],
  normal: ["normal"],
};

/** 快捷键可循环切换的过滤模式（不含 normal，因 F1-F4 对应前四项） */
export const FILTER_MODES: FilterMode[] = ["all", "critical", "warning", "observation"];

/** 过滤模式显示标签 */
export const FILTER_LABELS: Record<FilterMode, string> = {
  all: "全部",
  critical: "仅危急",
  warning: "仅警告",
  observation: "仅观察",
  normal: "仅正常",
};

/** 过滤模式对应的快捷键标签 */
export const FILTER_KEY_LABELS: Record<FilterMode, string> = {
  all: "F1",
  critical: "F2",
  warning: "F3",
  observation: "F4",
  normal: "",
};

/**
 * 严重度筛选控制器
 *
 * 管理当前活动的严重度过滤模式，提供筛选判断与通知。
 * 被 patientList、bedGrid、header 等组件在 refresh() 时读取，
 * 无需在 store 中维护过滤状态。
 */
export class FilterController {
  private _mode: FilterMode = "all";
  private _onChange: (() => void) | null = null;

  /** 获取当前过滤模式 */
  get mode(): FilterMode {
    return this._mode;
  }

  /** 是否启用了过滤（非"全部"模式） */
  get isActive(): boolean {
    return this._mode !== "all";
  }

  /** 当前过滤模式匹配的严重度列表（all 时返回所有 4 种） */
  get activeSeverities(): SeverityLevel[] {
    return FILTER_SEVERITY_MAP[this._mode];
  }

  /**
   * 判断给定严重度是否匹配当前过滤条件
   * 未启用过滤时（all）始终返回 true
   */
  matches(severity: SeverityLevel): boolean {
    return this.activeSeverities.includes(severity);
  }

  /** 过滤患者列表，仅返回匹配当前过滤模式的患者 */
  filterPatients<T extends { severity: SeverityLevel }>(patients: T[]): T[] {
    if (!this.isActive) return patients;
    return patients.filter((p) => this.matches(p.severity));
  }

  /** 设置过滤模式，触发 onChange 回调 */
  setMode(mode: FilterMode): void {
    if (this._mode !== mode) {
      this._mode = mode;
      this._onChange?.();
    }
  }

  /** 循环切换到下一个过滤模式（按 FILTER_MODES 顺序） */
  cycleMode(): void {
    const idx = FILTER_MODES.indexOf(this._mode);
    const next = FILTER_MODES[(idx + 1) % FILTER_MODES.length];
    this.setMode(next);
  }

  /** 注册状态变更回调（由 index.ts 注入，触发各组件重绘） */
  set onChange(cb: (() => void) | null) {
    this._onChange = cb;
  }

  /** 获取过滤模式显示标签 */
  getLabel(): string {
    return FILTER_LABELS[this._mode];
  }
}
