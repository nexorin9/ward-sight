import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { FilterController } from "../controls/filter";
import type { SearchController } from "../controls/search";
import type { SeverityLevel, WardArea, Patient } from "../types";
import { getColorTheme } from "./colors";

/** 从当前主题获取严重度对应的 blessed 标签（每次调用获取最新主题） */
function sevStyle(severity: SeverityLevel): { tag: string; name: string } {
  const color = getColorTheme().severity[severity];
  return { tag: `{${color}-fg}`, name: color };
}

/** 病区显示顺序 */
const AREA_ORDER: WardArea[] = ["ICU-A", "ICU-B", "ICU-C", "general"];

/**
 * 床位状态网格组件
 *
 * 以彩色字符方块展示每张病床的占用状态和患者严重度等级。
 * 按病区区域（ICU-A、ICU-B、ICU-C、General）分组排列，
 * 每行最多 10 床，空床灰色显示，选中床位高亮。
 * 支持严重度筛选：不匹配过滤条件的床位显示为灰色占位。
 */
export class BedGrid {
  private box: Widgets.BoxElement;
  private store: WardStore;
  private filterController: FilterController;
  private searchController: SearchController | null;
  private _selectedBedId: string | null = null;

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

  /** 当前选中的床位 ID */
  get selectedBedId(): string | null {
    return this._selectedBedId;
  }

  /** 设置选中的床位 ID 并刷新 */
  selectBed(bedId: string | null): void {
    this._selectedBedId = bedId;
    this.refresh();
  }

  /** 获取显示顺序下的所有床位 ID 列表 */
  private getOrderedBedIds(): string[] {
    const s = this.store.getWardState();
    const ids: string[] = [];
    for (const area of AREA_ORDER) {
      const areaBeds = s.beds.filter((b) => b.wardArea === area);
      areaBeds.sort((a, b) => a.id.localeCompare(b.id));
      ids.push(...areaBeds.map((b) => b.id));
    }
    return ids;
  }

  /** 选中下一床位（按显示顺序） */
  selectNextBed(): void {
    const ids = this.getOrderedBedIds();
    if (ids.length === 0) return;
    const currentIdx = this._selectedBedId ? ids.indexOf(this._selectedBedId) : -1;
    const nextIdx = currentIdx < ids.length - 1 ? currentIdx + 1 : 0;
    this.selectBed(ids[nextIdx]);
  }

  /** 选中上一床位（按显示顺序） */
  selectPrevBed(): void {
    const ids = this.getOrderedBedIds();
    if (ids.length === 0) return;
    const currentIdx = this._selectedBedId ? ids.indexOf(this._selectedBedId) : -1;
    const prevIdx = currentIdx > 0 ? currentIdx - 1 : ids.length - 1;
    this.selectBed(ids[prevIdx]);
  }

  /** 根据当前 store 状态、过滤模式和搜索查询刷新网格显示 */
  refresh(): void {
    const s = this.store.getWardState();
    const lines: string[] = [];

    const areas: { label: string; key: string }[] = [
      { label: "ICU-A", key: "ICU-A" },
      { label: "ICU-B", key: "ICU-B" },
      { label: "ICU-C", key: "ICU-C" },
      { label: "General", key: "general" },
    ];

    // 过滤模式指示
    const filterLabel = this.filterController.isActive
      ? `  筛选: {bold}${this.filterController.getLabel()}{/bold}`
      : "";

    // 搜索模式指示
    const isSearching = this.searchController?.isActive ?? false;
    const hasQuery = isSearching && this.searchController!.hasQuery;

    /**
     * 判断某床位对应的患者是否匹配搜索
     * 不匹配的床位在搜索模式下显示为灰色占位
     */
    const bedMatchesSearch = (bedId: string): boolean => {
      if (!hasQuery || !this.searchController) return true;
      const patient = s.patients.find((p) => p.bedId === bedId);
      return patient ? this.searchController!.matchesPatient(patient) : true;
    };

    for (const area of areas) {
      const areaBeds = s.beds.filter((b) => b.wardArea === area.key);
      if (areaBeds.length === 0) continue;

      lines.push(` {bold}${area.label}{/bold}`);

      // 每行最多 10 床
      for (let i = 0; i < areaBeds.length; i += 10) {
        const row = areaBeds.slice(i, i + 10);
        const parts: string[] = [" "];
        for (const bed of row) {
          const sel = bed.id === this._selectedBedId;
          const matchesSearch = bedMatchesSearch(bed.id);

          if (bed.status === "empty") {
            parts.push(
              sel
                ? `{inverse}{white-fg}[${bed.id}]{/white-fg}{/inverse} `
                : `{gray-fg}[${bed.id}]{/gray-fg} `
            );
          } else {
            const patient = s.patients.find((p) => p.id === bed.patientId);
            const sev: SeverityLevel = patient?.severity ?? "normal";

            // 搜索模式：不匹配的患者床位显示为灰色占位
            if ((hasQuery && !matchesSearch) || (this.filterController.isActive && !this.filterController.matches(sev))) {
              parts.push(
                sel
                  ? `{inverse}{gray-fg}[${bed.id}]{/gray-fg}{/inverse} `
                  : `{gray-fg}[${bed.id}]{/gray-fg} `
              );
            } else if (hasQuery && matchesSearch) {
              // 搜索匹配项加亮显示（加粗+下划线）
              const st = sevStyle(sev);
              parts.push(
                sel
                  ? `{inverse}{bold}${st.tag}[${bed.id}]{/${st.name}-fg}{/bold}{/inverse} `
                  : `{bold}${st.tag}[${bed.id}]{/${st.name}-fg}{/bold} `
              );
            } else {
              const st = sevStyle(sev);
              parts.push(
                sel
                  ? `{inverse}${st.tag}[${bed.id}]{/${st.name}-fg}{/inverse} `
                  : `${st.tag}[${bed.id}]{/${st.name}-fg} `
              );
            }
          }
        }
        lines.push(parts.join(""));
      }
      lines.push("");
    }

    // 图例 + 过滤/搜索指示
    const t = getColorTheme();
    let legend =
      ` {bold}图例:{/bold} ` +
      `{${t.severity.critical}-fg}[危急]{/${t.severity.critical}-fg} ` +
      `{${t.severity.warning}-fg}[警告]{/${t.severity.warning}-fg} ` +
      `{${t.severity.observation}-fg}[观察]{/${t.severity.observation}-fg} ` +
      `{${t.severity.normal}-fg}[正常]{/${t.severity.normal}-fg} ` +
      `{${t.emptyBed}-fg}[空床]{/${t.emptyBed}-fg}`;
    if (this.filterController.isActive) {
      legend += `  {bold}筛选:${this.filterController.getLabel()}{/bold}`;
    }
    if (isSearching) {
      legend += `  {bold}搜索:${this.searchController!.query || "..."}{/bold}`;
    }
    lines.push(legend);

    this.box.setContent(lines.join("\n"));
  }
}
