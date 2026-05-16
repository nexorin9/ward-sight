import {
  validateConfig,
  ConfigLoader,
  DEFAULT_CONFIG,
} from "./config";

// 简化测试，仅覆盖 config.ts 中导出的工具函数
//（不含文件 I/O，因为 ConfigLoader I/O 在jest 环境下需要 mock fs）

describe("validateConfig", () => {
  describe("有效配置", () => {
    it("空对象应该通过验证", () => {
      const result = validateConfig({});
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("完整有效配置应该通过", () => {
      const config = {
        refreshInterval: 5000,
        colorTheme: "day",
        layout: "compact" as const,
        dataSource: { type: "mock" as const, refreshInterval: 5000 },
      };
      const result = validateConfig(config);
      expect(result.valid).toBe(true);
    });

    it("仅含 refreshInterval 应该通过", () => {
      const result = validateConfig({ refreshInterval: 3000 });
      expect(result.valid).toBe(true);
    });

    it("仅含 colorTheme 应该通过", () => {
      const result = validateConfig({ colorTheme: "night" });
      expect(result.valid).toBe(true);
    });

    it("night 主题应该有效", () => {
      const result = validateConfig({ colorTheme: "night" });
      expect(result.valid).toBe(true);
    });

    it("compact 布局应该有效", () => {
      const result = validateConfig({ layout: "compact" });
      expect(result.valid).toBe(true);
    });

    it("detail 布局应该有效", () => {
      const result = validateConfig({ layout: "detail" });
      expect(result.valid).toBe(true);
    });

    it("mock 数据源应该有效", () => {
      const result = validateConfig({ dataSource: { type: "mock" } });
      expect(result.valid).toBe(true);
    });

    it("file 数据源（带路径）应该有效", () => {
      const result = validateConfig({ dataSource: { type: "file", filePath: "/tmp/data.json" } });
      expect(result.valid).toBe(true);
    });
  });

  describe("无效配置", () => {
    it("非对象配置应该失败", () => {
      expect(validateConfig(null).valid).toBe(false);
      expect(validateConfig(undefined).valid).toBe(false);
      expect(validateConfig("string").valid).toBe(false);
      expect(validateConfig(123).valid).toBe(false);
    });

    it("无效的 refreshInterval（非数字）应该失败", () => {
      const result = validateConfig({ refreshInterval: "5000" });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("refreshInterval 必须是整数");
    });

    it("refreshInterval 小于最小值应该失败", () => {
      const result = validateConfig({ refreshInterval: 500 });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e: string) => e.includes("1000"))).toBe(true);
    });

    it("refreshInterval 大于最大值应该失败", () => {
      const result = validateConfig({ refreshInterval: 70000 });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e: string) => e.includes("60000"))).toBe(true);
    });

    it("refreshInterval 为浮点数应该失败", () => {
      const result = validateConfig({ refreshInterval: 5000.5 });
      expect(result.valid).toBe(false);
    });

    it("无效的 colorTheme 应该失败", () => {
      const result = validateConfig({ colorTheme: "morning" });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("colorTheme 必须是 'day' 或 'night'");
    });

    it("无效的 layout 应该失败", () => {
      const result = validateConfig({ layout: "wide" });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("layout 必须是 'compact' 或 'detail'");
    });

    it("缺少 filePath 的 file 数据源应该失败", () => {
      const result = validateConfig({ dataSource: { type: "file" } });
      expect(result.valid).toBe(false);
    });

    it("无效类型的数据源应该失败", () => {
      const result = validateConfig({ dataSource: { type: "http" } });
      expect(result.valid).toBe(false);
    });
  });

  describe("多字段验证", () => {
    it("多个错误应该全部报告", () => {
      const result = validateConfig({
        refreshInterval: -100,
        colorTheme: "invalid",
        layout: "big",
      });
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(3);
    });
  });
});

describe("DEFAULT_CONFIG", () => {
  it("应该有 refreshInterval", () => {
    expect(DEFAULT_CONFIG).toHaveProperty("refreshInterval");
    expect(typeof DEFAULT_CONFIG.refreshInterval).toBe("number");
  });

  it("应该有 colorTheme", () => {
    expect(DEFAULT_CONFIG).toHaveProperty("colorTheme");
    expect(DEFAULT_CONFIG.colorTheme).toBe("day");
  });

  it("应该有 layout", () => {
    expect(DEFAULT_CONFIG).toHaveProperty("layout");
    expect(DEFAULT_CONFIG.layout).toBe("compact");
  });

  it("应该有 dataSource", () => {
    expect(DEFAULT_CONFIG).toHaveProperty("dataSource");
    expect(DEFAULT_CONFIG.dataSource.type).toBe("mock");
  });
});

describe("ConfigLoader 静态方法", () => {
  let loader: ConfigLoader;

  beforeEach(() => {
    loader = new ConfigLoader();
    loader.invalidateCache();
  });

  it("load 应该返回有效配置", () => {
    const config = loader.load();
    expect(config).toHaveProperty("refreshInterval");
    expect(config).toHaveProperty("colorTheme");
    expect(config).toHaveProperty("layout");
    expect(config).toHaveProperty("dataSource");
  });

  it("load 应该使用缓存", () => {
    const config1 = loader.load();
    const config2 = loader.load();
    expect(config1).toBe(config2);
  });

  it("invalidateCache 应该清除缓存", () => {
    const config1 = loader.load();
    loader.invalidateCache();
    const config2 = loader.load();
    // 对象不同但值相同（因为配置相同）
    expect(config1).not.toBe(config2);
  });

  it("getConfigSources 应该返回路径信息", () => {
    const sources = loader.getConfigSources();
    expect(sources).toHaveProperty("user");
    expect(sources).toHaveProperty("project");
  });
});