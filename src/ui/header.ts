import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { FilterController } from "../controls/filter";
import { getColorTheme, colorize } from "./colors";

/** 获取距某时间戳的描述性年龄字符串 */
function dataAgeLabel(isoTimestamp: string, theme: ReturnType<typeof getColorTheme>): string {
  const diffMs = Date.now() - new Date(isoTimestamp).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 30) return colorize("刚刚", theme.severity.normal);
  if (diffSec < 60) return colorize(`${diffSec}s`, theme.severity.normal);
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    const stale = diffMin >= 1;
    const col = stale ? theme.abnormal : theme.severity.observation;
    return colorize(`${diffMin}m`, col);
  }
  const diffHr = Math.floor(diffMin / 60);
  return colorize(`${diffHr}h`, theme.abnormal);
}

/**
 * 病区摘要头部组件
 *
 * 在 blessed.box 容器中渲染顶部摘要栏，包含：
 * - 总床位数、已占用数、空床数
 * - 各严重度级别（危急/警告/观察/正常）按颜色分组的患者计数
 * - 今日入院数、出院数
 * - 数据刷新时间
 * - 过滤模式下显示筛选后的计数
 */
export class WardHeader {
  private box: Widgets.BoxElement;
  private store: WardStore;
  private filterController: FilterController;

  constructor(store: WardStore, box: Widgets.BoxElement, filterController: FilterController) {
    this.store = store;
    this.box = box;
    this.filterController = filterController;

    // 监听 store 数据更新事件自动重绘
    store.on("update", () => this.refresh());
  }

  /** 根据当前 store 状态刷新头部显示内容 */
  refresh(): void {
    const theme = getColorTheme();
    const s = this.store.getWardState();
    const totalBeds = s.beds.length;
    const occupiedBeds = s.beds.filter((b) => b.status === "occupied").length;
    const emptyBeds = totalBeds - occupiedBeds;

    // 过滤模式下统计仅匹配过滤条件的患者
    const displayPatients = this.filterController.isActive
      ? this.filterController.filterPatients(s.patients)
      : s.patients;

    const criticalCount = displayPatients.filter((p) => p.severity === "critical").length;
    const warningCount = displayPatients.filter((p) => p.severity === "warning").length;
    const obsCount = displayPatients.filter((p) => p.severity === "observation").length;
    const normalCount = displayPatients.filter((p) => p.severity === "normal").length;

    const admissionsToday = this.store.getAdmissionsToday();
    const dischargesToday = this.store.getDischargesToday();
    const alertCount = this.store.getUnacknowledgedAlertCount();
    const lastRefresh = this.store.getLastRefreshTime();

    const ageLabel = dataAgeLabel(lastRefresh, theme);

    // 过滤模式指示
    const filterLabel = this.filterController.isActive
      ? `  {bold}[${this.filterController.getLabel()}]{/bold}`
      : "";

    this.box.setContent(
      ` {bold}WardSight{/bold} 病区态势 ` +
      `床位: {bold}${occupiedBeds}{/bold}/${totalBeds} ` +
      `(空床${colorize(`${emptyBeds}`, theme.emptyBed)})  ` +
      `${colorize(`危急:${criticalCount}`, theme.severity.critical)} ` +
      `${colorize(`警告:${warningCount}`, theme.severity.warning)} ` +
      `${colorize(`观察:${obsCount}`, theme.severity.observation)} ` +
      `${colorize(`正常:${normalCount}`, theme.severity.normal)}  ` +
      `入院:${admissionsToday} 出院:${dischargesToday}  ` +
      `{bold}告警:${alertCount}{/bold}` +
      filterLabel +
      `  ${ageLabel}`
    );
  }
}
