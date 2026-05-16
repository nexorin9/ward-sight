import * as fs from "fs";
import * as path from "path";
import type {
  WardConfig,
  ColorTheme,
  DataSourceConfig,
  DataSourceType,
} from "./types";

/** 配置存储目录（~/.wardsight/） */
function getConfigDir(): string {
  const home = process.env.HOME || process.env.USERPROFILE || ".";
  return path.join(home, ".wardsight");
}

/** 用户级配置文件路径：~/.wardsight/config.json */
function getUserConfigFile(): string {
  return path.join(getConfigDir(), "config.json");
}

/** 项目级配置文件路径：./wardsight.config.json（优先级高于用户级） */
function getProjectConfigFile(): string {
  return path.resolve("./wardsight.config.json");
}

/** 内嵌默认配置常量 */
export const DEFAULT_CONFIG = Object.freeze({
  refreshInterval: 5000,
  colorTheme: "day",
  layout: "compact",
  dataSource: { type: "mock" as const, refreshInterval: 5000 },
}) as Readonly<WardConfig>;

/** refreshInterval 有效范围（毫秒） */
const MIN_REFRESH_INTERVAL = 1000;
const MAX_REFRESH_INTERVAL = 60000;

/** 验证颜色主题值 */
function isValidColorTheme(value: unknown): value is ColorTheme {
  return value === "day" || value === "night";
}

/** 验证布局模式值 */
function isValidLayoutMode(value: unknown): value is "compact" | "detail" {
  return value === "compact" || value === "detail";
}

/** 验证数据源类型 */
function isValidDataSourceType(value: unknown): value is DataSourceType {
  return value === "mock" || value === "file";
}

/** 验证 Mock 数据源配置 */
function isValidMockDataSourceConfig(
  cfg: unknown
): cfg is { type: "mock"; refreshInterval?: number } {
  if (typeof cfg !== "object" || cfg === null) return false;
  const c = cfg as Record<string, unknown>;
  return c.type === "mock";
}

/** 验证 File 数据源配置 */
function isValidFileDataSourceConfig(
  cfg: unknown
): cfg is { type: "file"; filePath: string; playbackSpeed?: number; loop?: boolean } {
  if (typeof cfg !== "object" || cfg === null) return false;
  const c = cfg as Record<string, unknown>;
  return c.type === "file" && typeof c.filePath === "string";
}

/** 验证数据源配置 */
function isValidDataSourceConfig(value: unknown): value is DataSourceConfig {
  if (!isValidDataSourceType((value as Record<string, unknown>)?.type)) {
    return false;
  }
  const t = (value as Record<string, unknown>).type;
  if (t === "mock") return isValidMockDataSourceConfig(value);
  if (t === "file") return isValidFileDataSourceConfig(value);
  return false;
}

/**
 * 配置验证结果类型
 */
export interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * 验证配置对象的合法性
 * @param config 待验证的配置对象
 * @returns 验证结果，包含是否有效及错误信息列表
 */
export function validateConfig(
  config: unknown
): ConfigValidationResult {
  const errors: string[] = [];

  if (typeof config !== "object" || config === null) {
    return { valid: false, errors: ["配置必须是对象"] };
  }

  const cfg = config as Record<string, unknown>;

  // 验证 refreshInterval
  if ("refreshInterval" in cfg) {
    const ri = cfg.refreshInterval;
    if (typeof ri !== "number" || !Number.isInteger(ri)) {
      errors.push("refreshInterval 必须是整数");
    } else if (ri < MIN_REFRESH_INTERVAL || ri > MAX_REFRESH_INTERVAL) {
      errors.push(
        `refreshInterval 必须在 ${MIN_REFRESH_INTERVAL} - ${MAX_REFRESH_INTERVAL} 范围内`
      );
    }
  }

  // 验证 colorTheme
  if ("colorTheme" in cfg && !isValidColorTheme(cfg.colorTheme)) {
    errors.push("colorTheme 必须是 'day' 或 'night'");
  }

  // 验证 layout
  if ("layout" in cfg && !isValidLayoutMode(cfg.layout)) {
    errors.push("layout 必须是 'compact' 或 'detail'");
  }

  // 验证 dataSource
  if ("dataSource" in cfg && !isValidDataSourceConfig(cfg.dataSource)) {
    errors.push("dataSource 配置不合法");
  }

  return { valid: errors.length === 0, errors };
}

/**
 * ConfigLoader 类：统一管理配置的加载、合并与保存
 *
 * 配置优先级（从高到低）：
 * 1. 项目级配置文件 ./wardsight.config.json
 * 2. 用户级配置文件 ~/.wardsight/config.json
 * 3. 内嵌默认配置
 */
export class ConfigLoader {
  private cachedConfig: WardConfig | null = null;

  /** 加载用户级配置文件（~/.wardsight/config.json） */
  private loadUserConfig(): Partial<WardConfig> {
    try {
      const file = getUserConfigFile();
      if (fs.existsSync(file)) {
        const raw = fs.readFileSync(file, "utf-8");
        const parsed = JSON.parse(raw);
        const validation = validateConfig(parsed);
        if (!validation.valid) {
          console.warn(
            `[ConfigLoader] 用户配置文件验证失败: ${validation.errors.join(", ")}`
          );
        }
        return validation.valid ? (parsed as Partial<WardConfig>) : {};
      }
    } catch {
      // 文件不存在或解析失败，返回空
    }
    return {};
  }

  /** 加载项目级配置文件（./wardsight.config.json） */
  private loadProjectConfig(): Partial<WardConfig> {
    try {
      const file = getProjectConfigFile();
      if (fs.existsSync(file)) {
        const raw = fs.readFileSync(file, "utf-8");
        const parsed = JSON.parse(raw);
        const validation = validateConfig(parsed);
        if (!validation.valid) {
          console.warn(
            `[ConfigLoader] 项目配置文件验证失败: ${validation.errors.join(", ")}`
          );
        }
        return validation.valid ? (parsed as Partial<WardConfig>) : {};
      }
    } catch {
      // 文件不存在或解析失败，返回空
    }
    return {};
  }

  /**
   * 加载配置（支持多级优先级）
   * @param useCache 是否使用缓存（默认 true）
   * @returns 合并后的完整配置
   */
  load(useCache = true): WardConfig {
    if (useCache && this.cachedConfig !== null) {
      return this.cachedConfig;
    }

    // 加载各层级配置
    const projectConfig = this.loadProjectConfig();
    const userConfig = this.loadUserConfig();

    // 合并配置（优先级：项目 > 用户 > 默认）
    const merged = this.mergeWithDefaults(userConfig, projectConfig);

    this.cachedConfig = merged;
    return merged;
  }

  /**
   * 将部分配置与默认配置合并
   * @param userConfig 用户级部分配置
   * @param projectConfig 项目级部分配置（优先级更高）
   */
  private mergeWithDefaults(
    userConfig: Partial<WardConfig>,
    projectConfig: Partial<WardConfig>
  ): WardConfig {
    // 合并顺序：默认 < 用户 < 项目（后者覆盖前者）
    const base = {
      refreshInterval: DEFAULT_CONFIG.refreshInterval,
      colorTheme: DEFAULT_CONFIG.colorTheme,
      layout: DEFAULT_CONFIG.layout,
      dataSource: { ...DEFAULT_CONFIG.dataSource },
    };

    // 应用用户配置
    const withUser = this.applyPartial(base, userConfig);
    // 应用项目配置
    return this.applyPartial(withUser, projectConfig);
  }

  /** 将部分配置应用到基础配置 */
  private applyPartial(
    base: WardConfig,
    partial: Partial<WardConfig>
  ): WardConfig {
    return {
      refreshInterval:
        partial.refreshInterval ?? base.refreshInterval,
      colorTheme: partial.colorTheme ?? base.colorTheme,
      layout: partial.layout ?? base.layout,
      dataSource: partial.dataSource ?? base.dataSource,
    };
  }

  /**
   * 保存配置到用户级配置文件（~/.wardsight/config.json）
   * @param config 要保存的部分配置
   */
  save(config: Partial<WardConfig>): void {
    try {
      const dir = getConfigDir();
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const file = getUserConfigFile();
      const existing: Record<string, unknown> = {};
      if (fs.existsSync(file)) {
        Object.assign(existing, JSON.parse(fs.readFileSync(file, "utf-8")));
      }
      Object.assign(existing, config);
      fs.writeFileSync(file, JSON.stringify(existing, null, 2), "utf-8");
      // 清除缓存，下次 load() 会重新读取
      this.cachedConfig = null;
    } catch {
      // 写入失败静默处理（非关键功能）
    }
  }

  /** 清除缓存，强制下次 load() 重新读取 */
  invalidateCache(): void {
    this.cachedConfig = null;
  }

  /** 获取配置来源信息 */
  getConfigSources(): { user: string; project: string } {
    return {
      user: getUserConfigFile(),
      project: getProjectConfigFile(),
    };
  }
}

/** 全局单例 ConfigLoader 实例 */
export const configLoader = new ConfigLoader();

/**
 * 从 ~/.wardsight/config.json 加载已保存的配置（兼容旧 API）
 * 返回部分配置对象（文件不存在或解析失败返回空对象）
 * @deprecated 使用 configLoader.load() 替代
 */
export function loadConfig(): Partial<WardConfig> {
  return configLoader.load(false); // 强制重新读取，不用缓存
}

/**
 * 保存配置到 ~/.wardsight/config.json（兼容旧 API）
 * 与现有配置合并（不会覆盖未指定的字段）
 * @deprecated 使用 configLoader.save() 替代
 */
export function saveConfig(config: Partial<WardConfig>): void {
  configLoader.save(config);
}

/**
 * 单独保存主题模式
 */
export function saveTheme(colorTheme: ColorTheme): void {
  configLoader.save({ colorTheme });
}

/**
 * 单独保存数据源配置
 */
export function saveDataSource(dataSource: DataSourceConfig): void {
  configLoader.save({ dataSource });
}

/**
 * 获取默认配置
 * @deprecated 使用 DEFAULT_CONFIG 常量替代
 */
export function getDefaultConfig(): WardConfig {
  return { ...DEFAULT_CONFIG };
}

/**
 * 合并用户配置与默认配置（用户配置优先）
 * @deprecated 使用 configLoader.load() 替代
 */
export function mergeConfig(userConfig: Partial<WardConfig>): WardConfig {
  // 先加载项目配置，再合并用户配置
  const projectConfig: Partial<WardConfig> = {};
  const base = {
    refreshInterval: DEFAULT_CONFIG.refreshInterval,
    colorTheme: DEFAULT_CONFIG.colorTheme,
    layout: DEFAULT_CONFIG.layout,
    dataSource: { ...DEFAULT_CONFIG.dataSource },
  };
  const withProject = {
    refreshInterval:
      projectConfig.refreshInterval ?? DEFAULT_CONFIG.refreshInterval,
    colorTheme:
      projectConfig.colorTheme ?? DEFAULT_CONFIG.colorTheme,
    layout:
      projectConfig.layout ?? DEFAULT_CONFIG.layout,
    dataSource:
      projectConfig.dataSource ?? DEFAULT_CONFIG.dataSource,
  };
  return {
    refreshInterval: userConfig.refreshInterval ?? withProject.refreshInterval,
    colorTheme: userConfig.colorTheme ?? withProject.colorTheme,
    layout: userConfig.layout ?? withProject.layout,
    dataSource: userConfig.dataSource ?? withProject.dataSource,
  };
}