import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { FilterController } from "../controls/filter";
import type { SearchController } from "../controls/search";
import { getColorTheme, colorize } from "./colors";

/** 严重度排序权重（值越小越靠前） */
const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  warning: 1,
  observation: 2,
  normal: 3,
};

/**
 * 患者列表面板组件
 *
 * 按严重度从高到低列出当前病区全部患者，每行显示床号、姓名、
 * 严重度标记和诊断缩写。选中行高亮显示，自动随 store 数据刷新。
 * 支持严重度筛选：启用过滤时仅显示匹配的患者。
 */
export class PatientList {
  private box: Widgets.BoxElement;
  private store: WardStore;
  private filterController: FilterController;
  private searchController: SearchController | null;
  private _selectedPatientId: string | null = null;
  // 排序后患者 ID 列表缓存（避免每次 refresh 重新排序整个列表）
  private _cachedSortedIds: string[] = [];
  // 缓存版本号（用于判断是否需要重新排序）
  private _cacheVersion = -1;

  constructor(
    store: WardStore,
    box: Widgets.BoxElement,
    filterController: FilterController,
    searchController: SearchController | null = null,
  ) {
    this.store = store;
    this.box = box;
    this.filterController = filterController;
    this.searchController = searchController;
    store.on("update", () => this.refresh());
  }

  /** 当前选中的患者 ID */
  get selectedPatientId(): string | null {
    return this._selectedPatientId;
  }

  /** 设置选中的患者 ID 并刷新 */
  selectPatient(patientId: string | null): void {
    this._selectedPatientId = patientId;
    // 选中操作不改变排序缓存，无需 invalidate
    this.refresh();
  }

  /** 获取显示顺序下、经筛选的患者 ID 列表（带缓存避免重复排序） */
  private getSortedPatientIds(): string[] {
    const s = this.store.getWardState();
    const len = s.patients.length;
    // 如果患者数量未变且缓存版本未更新，跳过排序直接返回缓存
    if (len === this._cacheVersion && this._cachedSortedIds.length > 0) {
      return this._cachedSortedIds;
    }
    const filtered = this.filterController.filterPatients(s.patients);
    const sorted = [...filtered]
      .sort(
        (a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9),
      )
      .map((p) => p.id);
    this._cachedSortedIds = sorted;
    this._cacheVersion = len;
    return sorted;
  }

  /** 选中下一患者（按严重度排序） */
  selectNextPatient(): void {
    const ids = this.getSortedPatientIds();
    if (ids.length === 0) return;
    const currentIdx = this._selectedPatientId ? ids.indexOf(this._selectedPatientId) : -1;
    const nextIdx = currentIdx < ids.length - 1 ? currentIdx + 1 : 0;
    this.selectPatient(ids[nextIdx]);
  }

  /** 选中上一患者（按严重度排序） */
  selectPrevPatient(): void {
    const ids = this.getSortedPatientIds();
    if (ids.length === 0) return;
    const currentIdx = this._selectedPatientId ? ids.indexOf(this._selectedPatientId) : -1;
    const prevIdx = currentIdx > 0 ? currentIdx - 1 : ids.length - 1;
    this.selectPatient(ids[prevIdx]);
  }

  /** 使排序缓存失效（当过滤模式或搜索查询改变时调用） */
  invalidateCache(): void {
    this._cacheVersion = -1;
  }

  /** 根据当前 store 状态、过滤模式和搜索查询刷新列表显示 */
  refresh(): void {
    const s = this.store.getWardState();
    let shown = this.filterController.filterPatients(s.patients);
    const isSearching = this.searchController?.isActive ?? false;
    if (isSearching && this.searchController) {
      shown = this.searchController.search(shown);
    }
    const sorted = [...shown].sort(
      (a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
    );

    // 过滤模式与搜索模式指示
    const filterLabel = this.filterController.isActive
      ? ` (${this.filterController.getLabel()})`
      : "";
    const searchLabel = isSearching
      ? ` 搜索"${this.searchController!.query}"`
      : "";

    const lines: string[] = [
      ` {bold}患者列表{/bold}${filterLabel}${searchLabel}（共 ${sorted.length} 人）`,
      ` ${"─".repeat(56)}`,
    ];

    const theme = getColorTheme();
    for (const p of sorted) {
      const severityTag =
        p.severity === "critical"
          ? colorize("●危", theme.severity.critical)
          : p.severity === "warning"
            ? colorize("●警", theme.severity.warning)
            : p.severity === "observation"
              ? colorize("●观", theme.severity.observation)
              : colorize("●正", theme.severity.normal);

      const line = ` ${p.bedId} ${p.name} ${severityTag} ${p.diagnosis}`;

      if (p.id === this._selectedPatientId) {
        lines.push(`{inverse}${line}{/inverse}`);
      } else {
        lines.push(line);
      }
    }

    if (sorted.length === 0) {
      lines.push("  (暂无患者)");
    }

    this.box.setContent(lines.join("\n"));
  }
}
