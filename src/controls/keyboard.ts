import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { BedGrid } from "../ui/bedGrid";
import type { PatientList } from "../ui/patientList";
import type { DetailView } from "../ui/detailView";
import type { LayoutRegions } from "../ui/screen";
import { setColorTheme, DAY_THEME, NIGHT_THEME } from "../ui/colors";
import { FilterController, FILTER_MODES } from "./filter";
import { SearchController } from "./search";

/** 视图模式 */
export type ViewMode = "overview" | "detail";

/** 焦点区域 */
export type FocusArea = "grid" | "list" | "vitals" | "alerts";

/** 焦点区域循环顺序 */
export const FOCUS_AREAS: FocusArea[] = ["grid", "list", "vitals", "alerts"];

export const FOCUS_AREA_LABELS: Record<FocusArea, string> = {
  grid: "床位网格",
  list: "患者列表",
  vitals: "体征仪表盘",
  alerts: "告警面板",
};

/**
 * 键盘控制器——集中管理所有键盘输入与导航
 *
 * 职责：
 * - 焦点切换（Tab/Shift-Tab 在四个区域间循环）
 * - 区域内部导航（方向键在床位网格/患者列表中移动选中项）
 * - 视图切换（Enter 打开详情、Esc 返回概览）
 * - 全局快捷键（q 退出、r 刷新、n 夜间模式）
 */
export class KeyboardController {
  private store: WardStore;
  private screen: Widgets.Screen;
  private bedGrid: BedGrid;
  private patientList: PatientList;
  private detailView: DetailView;
  private vitalsBox: Widgets.BoxElement;
  private alertsBox: Widgets.BoxElement;
  private layout: LayoutRegions;

  // 视图与焦点状态
  private _currentView: ViewMode = "overview";
  private _currentFocus: FocusArea = "grid";
  private _selectedPatientId: string | null = null;

  /** 焦点边框更新回调（由 index.ts 注入） */
  private filterController: FilterController;
  private _updateFocusBorders: (() => void) | null = null;

  /** 状态栏刷新回调（由 index.ts 注入） */
  private _updateStatusBar: (() => void) | null = null;

  /** 刷新切换回调（由 index.ts 注入，Space 键调用） */
  private _onRefreshToggle: (() => void) | null = null;

  /** 搜索控制器 */
  private _searchController: SearchController;

  /** 主题切换回调（由 index.ts 注入，用于更新屏幕背景色并持久化） */
  private _onThemeToggle: (() => void) | null = null;

  /** Enter 在搜索模式下选中匹配项后的回调（由 index.ts 注入） */
  private _onSearchSelect: ((patientId: string) => void) | null = null;

  constructor(
    store: WardStore,
    screen: Widgets.Screen,
    bedGrid: BedGrid,
    patientList: PatientList,
    detailView: DetailView,
    vitalsBox: Widgets.BoxElement,
    alertsBox: Widgets.BoxElement,
    layout: LayoutRegions,
    filterController: FilterController,
    searchController: SearchController,
  ) {
    this.store = store;
    this.screen = screen;
    this.bedGrid = bedGrid;
    this.patientList = patientList;
    this.detailView = detailView;
    this.vitalsBox = vitalsBox;
    this.alertsBox = alertsBox;
    this.layout = layout;
    this.filterController = filterController;
    this._searchController = searchController;
  }

  // ==================== 状态访问器 ====================

  get currentView(): ViewMode {
    return this._currentView;
  }

  get currentFocus(): FocusArea {
    return this._currentFocus;
  }

  get selectedPatientId(): string | null {
    return this._selectedPatientId;
  }

  /** 注入焦点边框更新回调 */
  set onUpdateFocusBorders(cb: () => void) {
    this._updateFocusBorders = cb;
  }

  /** 注入状态栏刷新回调 */
  set onUpdateStatusBar(cb: () => void) {
    this._updateStatusBar = cb;
  }

  /** 刷新当前焦点区域边框 */
  private triggerFocusBorders(): void {
    this._updateFocusBorders?.();
  }

  /** 刷新状态栏显示 */
  private triggerStatusBar(): void {
    this._updateStatusBar?.();
  }

  /** 注入刷新切换回调（Space 键） */
  set onRefreshToggle(cb: () => void) {
    this._onRefreshToggle = cb;
  }

  /** 注入搜索模式 Enter 选中回调 */
  set onSearchSelect(cb: (patientId: string) => void) {
    this._onSearchSelect = cb;
  }

  /** 注入主题切换回调 */
  set onThemeToggle(cb: () => void) {
    this._onThemeToggle = cb;
  }

  // ==================== 键盘注册 ====================

  /** 注册全部键盘监听器 */
  setup(): void {
    // === 搜索模式：字符输入捕获（在命名 handler 之前注册，优先处理） ===
    this.screen.on("keypress", (_ch: string, key: any) => {
      if (!this._searchController.isActive) return;

      // Backspace 删除末字符
      if (key.name === "backspace") {
        this._searchController.deleteChar();
        this.triggerStatusBar();
        return;
      }

      // 可打印 ASCII 字符追加到查询
      if (_ch && _ch.length === 1) {
        const code = _ch.charCodeAt(0);
        if (code >= 0x20 && code <= 0x7e) {
          this._searchController.addChar(_ch);
          this.triggerStatusBar();
        }
      }
    });

    // === 搜索模式快捷键 ===
    // /: 进入搜索模式
    this.screen.key("/", () => {
      if (this._currentView !== "overview") return;
      this._searchController.activate();
      this.triggerStatusBar();
    });

    // === 全局快捷键 ===
    // q / C-c: 退出程序（搜索模式下不退出）
    this.screen.key(["q", "C-c"], () => {
      if (this._searchController.isActive) return;
      process.exit(0);
    });

    // r: 手动刷新数据（搜索模式下不触发）
    this.screen.key("r", () => {
      if (this._searchController.isActive) return;
      this.store.reset();
      this.triggerStatusBar();
    });

    // n: 切换夜间模式（搜索模式下不触发）
    this.screen.key("n", () => {
      if (this._searchController.isActive) return;
      const currentTheme = this.store.getConfig().colorTheme;
      const newTheme = currentTheme === "day" ? "night" : "day";
      this.store.updateConfig({ colorTheme: newTheme });
      setColorTheme(newTheme === "night" ? NIGHT_THEME : DAY_THEME);
      this.triggerFocusBorders();
      this.triggerStatusBar();
      this._onThemeToggle?.();
    });

    // === 严重度筛选 ===
    // F1: 显示全部（搜索模式下不触发）
    this.screen.key("f1", () => {
      if (this._searchController.isActive) return;
      this.filterController.setMode("all");
      this.triggerStatusBar();
    });

    // F2: 仅危急（搜索模式下不触发）
    this.screen.key("f2", () => {
      if (this._searchController.isActive) return;
      this.filterController.setMode("critical");
      this.triggerStatusBar();
    });

    // F3: 仅警告（搜索模式下不触发）
    this.screen.key("f3", () => {
      if (this._searchController.isActive) return;
      this.filterController.setMode("warning");
      this.triggerStatusBar();
    });

    // F4: 仅观察（搜索模式下不触发）
    this.screen.key("f4", () => {
      if (this._searchController.isActive) return;
      this.filterController.setMode("observation");
      this.triggerStatusBar();
    });

    // === 焦点切换 ===
    // Tab: 切换到下一焦点区域（搜索模式下不触发）
    this.screen.key("tab", () => {
      if (this._searchController.isActive) return;
      if (this._currentView !== "overview") return;
      const idx = FOCUS_AREAS.indexOf(this._currentFocus);
      this._currentFocus = FOCUS_AREAS[(idx + 1) % FOCUS_AREAS.length];
      this.triggerFocusBorders();
      this.triggerStatusBar();
    });

    // Shift-Tab: 切换到上一焦点区域（搜索模式下不触发）
    this.screen.key("S-tab", () => {
      if (this._searchController.isActive) return;
      if (this._currentView !== "overview") return;
      const idx = FOCUS_AREAS.indexOf(this._currentFocus);
      this._currentFocus = FOCUS_AREAS[(idx - 1 + FOCUS_AREAS.length) % FOCUS_AREAS.length];
      this.triggerFocusBorders();
      this.triggerStatusBar();
    });

    // === 方向键导航 ===
    // ↓: 下移
    this.screen.key("down", () => this.navigateDown());
    // ↑: 上移
    this.screen.key("up", () => this.navigateUp());
    // →: 右移（仅网格模式有效）
    this.screen.key("right", () => this.navigateRight());
    // ←: 左移（仅网格模式有效）
    this.screen.key("left", () => this.navigateLeft());

    // === 视图切换 ===
    // Enter: 打开选中患者的详情（搜索模式下选中第一个匹配）
    this.screen.key("enter", () => {
      // 搜索模式：选中第一个匹配患者
      if (this._searchController.isActive) {
        const state = this.store.getWardState();
        const firstMatch = this._searchController.getFirstMatchId(state.patients);
        if (firstMatch) {
          this._searchController.deactivate();
          this._onSearchSelect?.(firstMatch);
        }
        return;
      }
      if (this._currentView !== "overview") return;
      const pid =
        this.patientList.selectedPatientId ??
        (this.bedGrid.selectedBedId
          ? this.store.getPatientByBedId(this.bedGrid.selectedBedId)?.id ?? null
          : null);
      if (pid) {
        this._selectedPatientId = pid;
        this._currentView = "detail";
        this.detailView.show(pid);
      }
    });

    // Esc: 取消搜索 / 关闭详情视图返回概览
    this.screen.key("escape", () => {
      // 搜索模式：取消搜索
      if (this._searchController.isActive) {
        this._searchController.deactivate();
        this.triggerStatusBar();
        return;
      }
      if (this._currentView === "detail") {
        this._currentView = "overview";
        this.detailView.hide();
        this.triggerFocusBorders();
        this.triggerStatusBar();
      }
    });

    // Space: 暂停/恢复自动刷新（搜索模式下输入空格）
    this.screen.key("space", () => {
      if (this._searchController.isActive) return;
      this._onRefreshToggle?.();
      this.triggerStatusBar();
    });
  }

  // ==================== 方向导航 ====================

  /** 方向键：下移 */
  private navigateDown(): void {
    if (this._searchController.isActive) return;
    if (this._currentView !== "overview") return;

    switch (this._currentFocus) {
      case "grid":
        this.bedGrid.selectNextBed();
        this.syncGridSelectionToList();
        break;
      case "list":
        this.patientList.selectNextPatient();
        break;
      case "vitals":
        this.vitalsBox.scroll(1);
        this.screen.render();
        break;
      case "alerts":
        this.alertsBox.scroll(1);
        this.screen.render();
        break;
    }
  }

  /** 方向键：上移 */
  private navigateUp(): void {
    if (this._searchController.isActive) return;
    if (this._currentView !== "overview") return;

    switch (this._currentFocus) {
      case "grid":
        this.bedGrid.selectPrevBed();
        this.syncGridSelectionToList();
        break;
      case "list":
        this.patientList.selectPrevPatient();
        break;
      case "vitals":
        this.vitalsBox.scroll(-1);
        this.screen.render();
        break;
      case "alerts":
        this.alertsBox.scroll(-1);
        this.screen.render();
        break;
    }
  }

  /** 方向键：右移（仅网格模式） */
  private navigateRight(): void {
    if (this._searchController.isActive) return;
    if (this._currentView !== "overview" || this._currentFocus !== "grid") return;
    this.bedGrid.selectNextBed();
    this.syncGridSelectionToList();
  }

  /** 方向键：左移（仅网格模式） */
  private navigateLeft(): void {
    if (this._searchController.isActive) return;
    if (this._currentView !== "overview" || this._currentFocus !== "grid") return;
    this.bedGrid.selectPrevBed();
    this.syncGridSelectionToList();
  }

  /**
   * 将床位网格的选中同步到患者列表
   * 当在网格中选中某床位时，若该床位有患者，自动在患者列表中同步选中
   */
  private syncGridSelectionToList(): void {
    const bedId = this.bedGrid.selectedBedId;
    if (!bedId) return;
    const patient = this.store.getPatientByBedId(bedId);
    if (patient) {
      this.patientList.selectPatient(patient.id);
    }
  }
}
