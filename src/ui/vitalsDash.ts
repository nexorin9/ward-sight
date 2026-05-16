import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";
import type { VitalSigns, WardState } from "../types";
import { getColorTheme, colorize } from "./colors";

/** 生成距某 ISO 时间戳的描述性年龄（秒数） */
function vitalAgeSeconds(isoTimestamp: string): number {
  return Math.floor((Date.now() - new Date(isoTimestamp).getTime()) / 1000);
}

/**
 * 生命体征仪表盘组件
 *
 * 两种显示模式：
 * - 患者模式：选中某患者时，显示该患者的心率、血压、SpO2、体温、呼吸率（含 ASCII 仪表条 + 颜色标记）
 * - 全病区模式：未选中患者时，显示全病区各体征异常统计（柱状图 + 计数）
 */
export class VitalsDash {
  private box: Widgets.BoxElement;
  private store: WardStore;
  private _selectedPatientId: string | null = null;

  constructor(store: WardStore, box: Widgets.BoxElement) {
    this.store = store;
    this.box = box;
    store.on("update", () => this.refresh());
  }

  /** 当前选中的患者 ID */
  get selectedPatientId(): string | null {
    return this._selectedPatientId;
  }

  /** 设置选中的患者 ID 并刷新（null = 全病区模式） */
  selectPatient(patientId: string | null): void {
    this._selectedPatientId = patientId;
    this.refresh();
  }

  /** 根据当前 store 状态刷新显示 */
  refresh(): void {
    const s = this.store.getWardState();

    if (this._selectedPatientId) {
      const vitals = s.vitals.get(this._selectedPatientId);
      const patient = s.patients.find((p) => p.id === this._selectedPatientId);
      if (vitals && patient) {
        this.box.setContent(this.buildPatientView(vitals, patient.name));
        return;
      }
    }
    this.box.setContent(this.buildWardView(s));
  }

  // ==================== 患者模式 ====================

  /**
   * 绘制指定患者的体征仪表条
   * 每行：标签 + 仪表条（█填充░空白） + 数值 + 单位
   * 超出正常范围数值用红色标记，正常用绿色
   */
  private buildPatientView(v: VitalSigns, name: string): string {
    const theme = getColorTheme();
    const ageSec = vitalAgeSeconds(v.timestamp);
    const ageStr = ageSec >= 60
      ? colorize(" ?", theme.abnormal)
      : ageSec >= 30
        ? colorize(" " + ageSec + "s", theme.severity.warning)
        : "";

    const lines: string[] = [
      ` {bold}${name}{/bold} - 体征${ageStr}`,
      ` ${"─".repeat(44)}`,
    ];

    // 心率
    const hrAbnormal = v.heartRate < 60 || v.heartRate > 100;
    lines.push(this.gaugeLine("HR", v.heartRate, 30, 160, "bpm", hrAbnormal));

    // 血压（两个值）
    const themeBp = getColorTheme();
    const sbpAbnormal = v.bloodPressure.systolic < 100 || v.bloodPressure.systolic > 130;
    const dbpAbnormal = v.bloodPressure.diastolic < 60 || v.bloodPressure.diastolic > 85;
    const bpColor = sbpAbnormal || dbpAbnormal ? themeBp.abnormal : themeBp.normal;
    const bpBar = this.makeGauge(v.bloodPressure.systolic, 60, 200, 12);
    const bpLabel = "BP".padEnd(3);
    lines.push(
      ` {${bpColor}-fg}${bpLabel} ${bpBar} ${String(v.bloodPressure.systolic).padStart(3)}` +
      `/${String(v.bloodPressure.diastolic).padEnd(3)} mmHg{/${bpColor}-fg}`
    );

    // SpO2
    const spO2Abnormal = v.spO2 < 95;
    lines.push(this.gaugeLine("SpO₂", v.spO2, 70, 100, "%", spO2Abnormal));

    // 体温
    const tempAbnormal = v.temperature < 36.0 || v.temperature > 37.5;
    lines.push(this.gaugeLine("Temp", v.temperature, 34, 40, "°C", tempAbnormal));

    // 呼吸率
    const rrAbnormal = v.respiratoryRate < 12 || v.respiratoryRate > 20;
    lines.push(this.gaugeLine("RR", v.respiratoryRate, 4, 40, "/m", rrAbnormal));

    return lines.join("\n");
  }

  /** 生成单条体征仪表行 */
  private gaugeLine(label: string, value: number, min: number, max: number, unit: string, abnormal: boolean): string {
    const theme = getColorTheme();
    const color = abnormal ? theme.abnormal : theme.normal;
    const bar = this.makeGauge(value, min, max, 12);
    const paddedLabel = label.padEnd(4);
    return ` {${color}-fg}${paddedLabel}${bar} ${String(Math.round(value * 10) / 10).padStart(6)} ${unit}{/${color}-fg}`;
  }

  /** 生成 ASCII 仪表条：█ 填充 + ░ 空白 */
  private makeGauge(value: number, min: number, max: number, barWidth: number): string {
    const clamped = Math.max(min, Math.min(max, value));
    const pct = (clamped - min) / (max - min);
    const filled = Math.round(pct * barWidth);
    return "█".repeat(Math.min(filled, barWidth)) + "░".repeat(Math.max(barWidth - filled, 0));
  }

  // ==================== 全病区模式 ====================

  /**
   * 全病区异常体征统计
   * 按体征类型分别统计异常患者数，以条形图展示
   */
  private buildWardView(s: WardState): string {
    const lines: string[] = [
      ` {bold}病区异常体征统计{/bold}`,
      ` ${"─".repeat(44)}`,
    ];

    const total = s.patients.length;

    // 逐患者检查各体征是否异常
    const counts = {
      heartRate: 0,
      bp: 0,
      spO2: 0,
      temperature: 0,
      respiratoryRate: 0,
    };

    let totalAbnormal = 0;

    for (const [, v] of s.vitals) {
      let patientHasAbnormal = false;

      if (v.heartRate < 60 || v.heartRate > 100) {
        counts.heartRate++;
        patientHasAbnormal = true;
      }
      if (
        v.bloodPressure.systolic < 100 || v.bloodPressure.systolic > 130 ||
        v.bloodPressure.diastolic < 60 || v.bloodPressure.diastolic > 85
      ) {
        counts.bp++;
        patientHasAbnormal = true;
      }
      if (v.spO2 < 95) {
        counts.spO2++;
        patientHasAbnormal = true;
      }
      if (v.temperature < 36.0 || v.temperature > 37.5) {
        counts.temperature++;
        patientHasAbnormal = true;
      }
      if (v.respiratoryRate < 12 || v.respiratoryRate > 20) {
        counts.respiratoryRate++;
        patientHasAbnormal = true;
      }

      if (patientHasAbnormal) totalAbnormal++;
    }

    const themeWard = getColorTheme();
    lines.push(
      ` 异常: {${themeWard.abnormal}-fg}${totalAbnormal}{/${themeWard.abnormal}-fg}  正常: {${themeWard.normal}-fg}${total - totalAbnormal}{/${themeWard.normal}-fg}  ` +
      `共 {bold}${total}{/bold} 人`
    );
    lines.push(` ${"─".repeat(44)}`);

    const items: { label: string; count: number }[] = [
      { label: "HR异常", count: counts.heartRate },
      { label: "BP异常", count: counts.bp },
      { label: "SpO₂低", count: counts.spO2 },
      { label: "体温异常", count: counts.temperature },
      { label: "RR异常", count: counts.respiratoryRate },
    ];

    for (const item of items) {
      const pct = total > 0 ? item.count / total : 0;
      const color = pct >= 0.3 ? themeWard.abnormal : pct >= 0.1 ? themeWard.severity.warning : themeWard.normal;
      const bar = this.makeGauge(item.count, 0, total, 16);
      lines.push(
        ` {${color}-fg}${item.label.padEnd(8)}${bar} ${String(item.count).padStart(2)}/${total}{/${color}-fg}`
      );
    }

    return lines.join("\n");
  }
}
