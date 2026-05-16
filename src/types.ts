/** 患者严重度等级 */
export type SeverityLevel = "normal" | "observation" | "warning" | "critical";

/** 床状态 */
export type BedStatus = "occupied" | "empty";

/** 病区区域 */
export type WardArea = "ICU-A" | "ICU-B" | "ICU-C" | "general";

/** 告警级别 */
export type AlertSeverity = "info" | "warning" | "critical";

/** 告警类型 */
export type AlertType =
  | "arrhythmia"
  | "hypotension"
  | "hypertension"
  | "desaturation"
  | "bradycardia"
  | "tachycardia"
  | "fever"
  | "hypothermia"
  | "tachypnea"
  | "bradypnea";

/** 颜色主题 */
export type ColorTheme = "day" | "night";

/** 布局模式 */
export type LayoutMode = "compact" | "detail";

/** 数据源类型 */
export type DataSourceType = "mock" | "file";

/** 文件数据源配置 */
export interface FileDataSourceConfig {
  type: "file";
  filePath: string;
  playbackSpeed?: number;
  loop?: boolean;
}

/** Mock 数据源配置 */
export interface MockDataSourceConfig {
  type: "mock";
  refreshInterval?: number;
}

/** 数据源配置联合类型 */
export type DataSourceConfig = FileDataSourceConfig | MockDataSourceConfig;

export interface Patient {
  id: string;
  name: string;
  gender: "male" | "female";
  age: number;
  diagnosis: string;
  admissionDate: string;
  severity: SeverityLevel;
  bedId: string;
}

export interface BloodPressure {
  systolic: number;
  diastolic: number;
}

export interface VitalSigns {
  patientId: string;
  heartRate: number;
  bloodPressure: BloodPressure;
  spO2: number;
  temperature: number;
  respiratoryRate: number;
  timestamp: string;
}

export interface Bed {
  id: string;
  wardArea: WardArea;
  status: BedStatus;
  patientId: string | null;
}

export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  patientId: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface WardState {
  beds: Bed[];
  patients: Patient[];
  vitals: Map<string, VitalSigns>;
  alerts: Alert[];
  lastUpdated: string;
}

export interface WardConfig {
  refreshInterval: number;
  colorTheme: ColorTheme;
  layout: LayoutMode;
  dataSource: DataSourceConfig;
}
