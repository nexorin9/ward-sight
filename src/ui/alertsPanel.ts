import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { WardState, Alert } from "../types";
import { getColorTheme } from "./colors";

/** 生成距某 ISO 时间戳的相对时间描述（中文） */
function relativeTime(isoTimestamp: string): string {
  const diffSec = Math.floor((Date.now() - new Date(isoTimestamp).getTime()) / 1000);
  if (diffSec < 60) return `${diffSec}秒前`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}小时前`;
}

/**
 * 告警/通知面板组件
 *
 * 实时显示病区内的告警事件：
 * - 每条告警显示：时间、床号、告警类型、严重度标记
 * - 新告警置顶，按时间倒序排列
 * - critical 告警闪烁或红色高亮
 * - 未确认告警数量显示在面板标题旁
 */
export class AlertsPanel {
  private box: Widgets.BoxElement;
  private store: WardStore;

  constructor(store: WardStore, box: Widgets.BoxElement) {
    this.store = store;
    this.box = box;

    // 监听数据更新和新告警事件
    store.on("update", () => this.refresh());
    store.on("alert", () => this.refresh());
  }

  /** 根据当前 store 状态刷新显示 */
  refresh(): void {
    const s = this.store.getWardState();
    const unacknowledged = s.alerts.filter((a) => !a.acknowledged).length;

    const lines: string[] = [];

    // 标题行：未确认告警数量
    const alertBadge = unacknowledged > 0
      ? `{bold}告警:{red-fg}${unacknowledged}{/red-fg}{/bold}`
      : "告警:0";
    lines.push(` ${alertBadge}  共 ${s.alerts.length} 条`);
    lines.push(` ${"─".repeat(50)}`);

    // 显示最多 15 条最新告警
    const displayAlerts = s.alerts.slice(0, 15);

    for (const alert of displayAlerts) {
      lines.push(this.formatAlertLine(alert, s));
    }

    if (displayAlerts.length === 0) {
      lines.push(" (暂无告警)");
    }

    this.box.setContent(lines.join("\n"));
  }

  /** 格式化单条告警行 */
  private formatAlertLine(alert: Alert, s: WardState): string {
    const theme = getColorTheme();
    const time = alert.timestamp.slice(11, 19);
    const relTime = relativeTime(alert.timestamp);

    // 查找患者对应的床号
    const patient = s.patients.find((p) => p.id === alert.patientId);
    const bedId = patient?.bedId ?? "??";

    // 严重度标签和颜色
    let alertColor: string;
    let severityLabel: string;
    switch (alert.severity) {
      case "critical":
        alertColor = theme.alert.critical;
        severityLabel = "CRIT";
        break;
      case "warning":
        alertColor = theme.alert.warning;
        severityLabel = "WARN";
        break;
      default:
        alertColor = theme.alert.info;
        severityLabel = "INFO";
    }

    const blink = alert.severity === "critical" ? "{blink}" : "";
    const blinkClose = alert.severity === "critical" ? "{/blink}" : "";
    const openTag = `{${alertColor}-fg}${blink}`;
    const closeTag = `${blinkClose}{/${alertColor}-fg}`;

    // 告警类型中文标签
    const typeLabel = this.getAlertTypeLabel(alert.type);

    // 已确认未确认标记
    const ackMark = alert.acknowledged ? " " : "{bold}*{/bold}";

    // 消息截断（避免超宽）
    const maxMsgLen = 40;
    const msg = alert.message.length > maxMsgLen
      ? alert.message.slice(0, maxMsgLen - 3) + "..."
      : alert.message;

    return ` {${alertColor}-fg}${time}{/${alertColor}-fg} ${relTime} ${ackMark}{bold}${bedId}{/bold} ${openTag}${severityLabel}${closeTag} ${typeLabel} ${msg}`;
  }

  /** 告警类型 → 中文简标 */
  private getAlertTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      tachycardia: "心动过速",
      bradycardia: "心动过缓",
      arrhythmia: "心律不齐",
      hypertension: "高血压",
      hypotension: "低血压",
      desaturation: "低氧血症",
      fever: "发热",
      hypothermia: "低体温",
      tachypnea: "呼吸过快",
      bradypnea: "呼吸过缓",
    };
    return labels[type] ?? type;
  }
}
