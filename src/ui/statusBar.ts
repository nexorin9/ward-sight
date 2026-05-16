import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { ViewMode, FocusArea } from "../controls/keyboard";
import type { FilterController } from "../controls/filter";
import type { SearchController } from "../controls/search";

/** FOCUS_AREA_LABELS 的独立副本，避免循环依赖 */
const AREA_LABELS: Record<FocusArea, string> = {
  grid: "床位网格",
  list: "患者列表",
  vitals: "体征仪表盘",
  alerts: "告警面板",
};

/**
 * 底部状态栏——显示帮助快捷键提示、系统状态和搜索输入
 *
 * 职责：
 * - 常规模式：左侧快捷键提示 + 中间视图/焦点/主题/刷新/筛选状态 + 右侧数据源与时间
 * - 搜索模式：切换为搜索输入提示（输入框 + 操作指引）
 */
export class StatusBar {
  private box: Widgets.BoxElement;
  private store: WardStore;
  private filterController: FilterController;
  private searchController: SearchController;
  private _getViewMode: () => ViewMode;
  private _getFocusArea: () => FocusArea;
  private _getRefreshStatus: () => "running" | "paused" | "stopped";

  constructor(
    box: Widgets.BoxElement,
    store: WardStore,
    filterController: FilterController,
    searchController: SearchController,
    getViewMode: () => ViewMode,
    getFocusArea: () => FocusArea,
    getRefreshStatus: () => "running" | "paused" | "stopped",
  ) {
    this.box = box;
    this.store = store;
    this.filterController = filterController;
    this.searchController = searchController;
    this._getViewMode = getViewMode;
    this._getFocusArea = getFocusArea;
    this._getRefreshStatus = getRefreshStatus;
  }

  /** 刷新状态栏内容 */
  refresh(): void {
    // 搜索模式：显示搜索输入提示
    if (this.searchController.isActive) {
      const q = this.searchController.query;
      const cursor = q.length > 0 ? "▌" : "";
      this.box.setContent(
        ` / {bold}搜索:{/bold} ${q}${cursor}  |  Esc=取消  Enter=选中第一个匹配项`,
      );
      return;
    }

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

    // 左侧：程序标识
    const prefix = "{bold}WardSight{/bold}";

    // 中间：状态信息
    const mode = this._getViewMode() === "detail" ? "详情" : "概览";
    const focusArea = AREA_LABELS[this._getFocusArea()];
    const theme = this.store.getConfig().colorTheme;
    const themeLabel = theme === "night" ? "夜间" : "日间";
    const refreshStatus = this._getRefreshStatus();
    const refreshLabel =
      refreshStatus === "running"
        ? "▶运行"
        : refreshStatus === "paused"
          ? "⏸暂停"
          : "■停止";
    const filterLabel = this.filterController.isActive
      ? ` 筛选:${this.filterController.getLabel()}`
      : "";

    const middle = `视图:${mode} 焦点:${focusArea} 主题:${themeLabel} 刷新:${refreshLabel}${filterLabel}`;

    // 右侧：数据源与时间
    const dataSource = this.store.getConfig().dataSource;
    const dataSrc = dataSource && typeof dataSource === "object" && dataSource.type === "file" ? "文件" : "模拟";
    const right = `${dataSrc} ${timeStr}`;

    this.box.setContent(
      ` ${prefix} | ${middle} | ${right}  /搜索 ↑↓=导航 Tab=切换 Enter=详情 F1-F4=筛选 Space=暂停/恢复 n=夜间 r=重置 q=退出`,
    );
  }
}
