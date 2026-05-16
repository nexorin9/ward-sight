import * as blessed from "blessed";
import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { VitalSigns } from "../types";
import { severityBadge, alertSeverityTag, getColorTheme, colorize } from "./colors";

/**
 * 患者详情视图——覆盖面板
 *
 * 在主体区域上叠加显示：
 * - 患者完整信息（姓名、年龄、性别、住院号、入院日期、诊断）
 * - 全部生命体征最新值及变化方向（↑↓ 箭头）
 * - 关联告警历史列表
 * - 按 Esc 关闭返回概览视图
 */
export class DetailView {
  private box: Widgets.BoxElement;
  private store: WardStore;
  private screen: Widgets.Screen;
  private _visible = false;
  private _patientId: string | null = null;
  private previousVitals: Map<string, VitalSigns> = new Map();

  constructor(
    store: WardStore,
    screen: Widgets.Screen,
    parent: Widgets.BoxElement,
  ) {
    this.store = store;
    this.screen = screen;

    // 创建覆盖面板（初始隐藏）
    this.box = blessed.box({
      parent,
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      tags: true,
      style: { fg: "white", bg: "black" },
      border: { type: "line", fg: 6 },  // cyan
      scrollable: true,
      alwaysScroll: true,
      scrollbar: { ch: " ", style: { inverse: true } },
      hidden: true,
    });

    // 监听体征更新事件，当详情视图打开时自动刷新
    store.on("vitalsUpdate", ({ patientId }: { patientId: string }) => {
      if (this._visible && patientId === this._patientId) {
        this.refresh();
      }
    });

    // 监听全局更新，同步告警列表变化
    store.on("update", () => {
      if (this._visible) {
        this.refresh();
      }
    });
  }

  /** 详情视图是否可见 */
  get visible(): boolean {
    return this._visible;
  }

  /** 当前显示的患者 ID */
  get patientId(): string | null {
    return this._patientId;
  }

  /** 打开指定患者的详情视图 */
  show(patientId: string): void {
    this._patientId = patientId;
    this._visible = true;

    // 快照当前体征，供趋势对比
    const state = this.store.getWardState();
    this.previousVitals = new Map(state.vitals);

    this.box.show();
    this.refresh();
  }

  /** 关闭详情视图，返回概览 */
  hide(): void {
    this._patientId = null;
    this._visible = false;
    this.box.hide();
    this.screen.render();
  }

  /** 根据当前 store 状态刷新面板内容 */
  refresh(): void {
    if (!this._patientId) return;

    const state = this.store.getWardState();
    const patient = state.patients.find((p) => p.id === this._patientId);
    if (!patient) {
      this.box.setContent(" {red-fg}患者数据不存在{/red-fg}");
      this.screen.render();
      return;
    }

    const currentVitals = state.vitals.get(this._patientId);
    const prevVitals = this.previousVitals.get(this._patientId);
    const patientAlerts = state.alerts
      .filter((a) => a.patientId === this._patientId)
      .slice(0, 20);

    const lines: string[] = [];

    // ===== 标题行 =====
    const sevBadge = severityBadge(patient.severity);
    lines.push(` {bold}${patient.name}{/bold}   ${sevBadge}`);
    lines.push(` ${"─".repeat(58)}`);

    // ===== 基本信息 =====
    const genderLabel = patient.gender === "male" ? "男" : "女";
    lines.push(` 床号: {bold}${patient.bedId}{/bold}    住院号: ${patient.id}`);
    lines.push(` 性别: ${genderLabel}         年龄: ${patient.age} 岁`);
    lines.push(` 入院日期: ${patient.admissionDate.slice(0, 10)}`);
    lines.push(` 诊断: ${patient.diagnosis}`);
    lines.push("");

    // ===== 生命体征 =====
    lines.push(` {bold}生命体征{/bold}`);
    lines.push(` ${"─".repeat(58)}`);

    if (currentVitals) {
      const prev = prevVitals ?? currentVitals;
      lines.push(this.vitalLine("心率 (HR)", `${currentVitals.heartRate} bpm`, currentVitals.heartRate, prev.heartRate, 60, 100));
      lines.push(this.vitalLine("收缩压 (SBP)", `${currentVitals.bloodPressure.systolic} mmHg`, currentVitals.bloodPressure.systolic, prev.bloodPressure.systolic, 100, 130));
      lines.push(this.vitalLine("舒张压 (DBP)", `${currentVitals.bloodPressure.diastolic} mmHg`, currentVitals.bloodPressure.diastolic, prev.bloodPressure.diastolic, 60, 85));
      lines.push(this.vitalLine("血氧 (SpO₂)", `${currentVitals.spO2}%`, currentVitals.spO2, prev.spO2, 95, 100));
      lines.push(this.vitalLine("体温 (Temp)", `${currentVitals.temperature.toFixed(1)}°C`, currentVitals.temperature, prev.temperature, 36.0, 37.5));
      lines.push(this.vitalLine("呼吸 (RR)", `${currentVitals.respiratoryRate} 次/分`, currentVitals.respiratoryRate, prev.respiratoryRate, 12, 20));
    } else {
      lines.push(" (暂无体征数据)");
    }

    lines.push("");

    // ===== 告警历史 =====
    lines.push(` {bold}告警历史{/bold}（最近 ${patientAlerts.length} 条）`);
    lines.push(` ${"─".repeat(58)}`);

    if (patientAlerts.length > 0) {
      for (const alert of patientAlerts) {
        const time = alert.timestamp.slice(11, 19);
        const tag = alertSeverityTag(alert.severity);
        const ackMark = alert.acknowledged ? " " : "{bold}*{/bold}";
        lines.push(` ${time} ${ackMark}${tag.open}${tag.label}${tag.close} ${alert.message}`);
      }
    } else {
      lines.push(" (无告警记录)");
    }

    // ===== 操作提示 =====
    lines.push("");
    const themeDv = getColorTheme();
    lines.push(` ${colorize("Esc 返回概览", themeDv.severity.observation)}`);

    this.box.setContent(lines.join("\n"));
    this.screen.render();
  }

  /**
   * 生成单条体征行，格式：
   *  标签              数值         ↑/↓  状态
   *
   * 异常值以红色标记，正常值以绿色标记，
   * 并显示与前次值的对比趋势箭头。
   */
  private vitalLine(
    label: string,
    valueStr: string,
    current: number,
    previous: number,
    normalMin: number,
    normalMax: number,
  ): string {
    const abnormal = current < normalMin || current > normalMax;
    const color = abnormal ? "red" : "green";

    // 趋势箭头（变化幅度 > 阈值时显示）
    let arrow = "─";
    const diff = current - previous;
    if (Math.abs(diff) > 0.5) {
      arrow = diff > 0 ? "↑" : "↓";
    }

    const statusLabel = abnormal ? "异常" : "正常";
    const line = `  ${label.padEnd(16)} ${valueStr.padEnd(12)} ${arrow}  ${statusLabel}`;
    return ` {${color}-fg}${line}{/${color}-fg}`;
  }
}
