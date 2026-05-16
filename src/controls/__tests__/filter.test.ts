import {
  FilterController,
  FilterMode,
  FILTER_MODES,
  FILTER_LABELS,
  FILTER_KEY_LABELS,
} from "../../controls/filter";
import type { SeverityLevel } from "../../types";

describe("FilterController", () => {
  let filter: FilterController;

  beforeEach(() => {
    filter = new FilterController();
  });

  describe("初始状态", () => {
    it("默认模式应该是 all", () => {
      expect(filter.mode).toBe("all");
    });

    it("默认不应该激活过滤", () => {
      expect(filter.isActive).toBe(false);
    });

    it("all 模式应该匹配所有严重度", () => {
      const severities: SeverityLevel[] = ["normal", "observation", "warning", "critical"];
      for (const s of severities) {
        expect(filter.matches(s)).toBe(true);
      }
    });
  });

  describe("setMode", () => {
    it("应该能切换到 critical 模式", () => {
      filter.setMode("critical");
      expect(filter.mode).toBe("critical");
      expect(filter.isActive).toBe(true);
    });

    it("应该能切换到 warning 模式", () => {
      filter.setMode("warning");
      expect(filter.mode).toBe("warning");
    });

    it("应该能切换到 observation 模式", () => {
      filter.setMode("observation");
      expect(filter.mode).toBe("observation");
    });

    it("应该能切换到 normal 模式", () => {
      filter.setMode("normal");
      expect(filter.mode).toBe("normal");
    });

    it("应该能切换回 all 模式", () => {
      filter.setMode("critical");
      filter.setMode("all");
      expect(filter.mode).toBe("all");
      expect(filter.isActive).toBe(false);
    });

    it("模式变更应该触发 onChange 回调", () => {
      let callCount = 0;
      filter.onChange = () => { callCount++; };
      filter.setMode("critical");
      expect(callCount).toBe(1);
      filter.setMode("warning");
      expect(callCount).toBe(2);
    });

    it("设置为相同模式不应该触发回调", () => {
      let callCount = 0;
      filter.onChange = () => { callCount++; };
      filter.setMode("critical");
      filter.setMode("critical");
      expect(callCount).toBe(1);
    });
  });

  describe("matches", () => {
    it("critical 模式应该只匹配 critical 患者", () => {
      filter.setMode("critical");
      expect(filter.matches("critical")).toBe(true);
      expect(filter.matches("warning")).toBe(false);
      expect(filter.matches("observation")).toBe(false);
      expect(filter.matches("normal")).toBe(false);
    });

    it("warning 模式应该只匹配 warning 患者", () => {
      filter.setMode("warning");
      expect(filter.matches("critical")).toBe(false);
      expect(filter.matches("warning")).toBe(true);
      expect(filter.matches("observation")).toBe(false);
      expect(filter.matches("normal")).toBe(false);
    });

    it("observation 模式应该只匹配 observation 患者", () => {
      filter.setMode("observation");
      expect(filter.matches("observation")).toBe(true);
      expect(filter.matches("critical")).toBe(false);
      expect(filter.matches("warning")).toBe(false);
      expect(filter.matches("normal")).toBe(false);
    });

    it("normal 模式应该只匹配 normal 患者", () => {
      filter.setMode("normal");
      expect(filter.matches("normal")).toBe(true);
      expect(filter.matches("critical")).toBe(false);
      expect(filter.matches("warning")).toBe(false);
      expect(filter.matches("observation")).toBe(false);
    });
  });

  describe("activeSeverities", () => {
    it("all 模式应该返回全部四种严重度", () => {
      expect(filter.activeSeverities).toEqual(["normal", "observation", "warning", "critical"]);
    });

    it("critical 模式应该只返回 critical", () => {
      filter.setMode("critical");
      expect(filter.activeSeverities).toEqual(["critical"]);
    });

    it("warning 模式应该只返回 warning", () => {
      filter.setMode("warning");
      expect(filter.activeSeverities).toEqual(["warning"]);
    });
  });

  describe("filterPatients", () => {
    const patients = [
      { id: "P1", severity: "critical" as SeverityLevel },
      { id: "P2", severity: "warning" as SeverityLevel },
      { id: "P3", severity: "observation" as SeverityLevel },
      { id: "P4", severity: "normal" as SeverityLevel },
    ];

    it("all 模式应该返回所有患者", () => {
      const result = filter.filterPatients(patients);
      expect(result).toHaveLength(4);
    });

    it("critical 模式应该只返回 critical 患者", () => {
      filter.setMode("critical");
      const result = filter.filterPatients(patients);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("P1");
    });

    it("warning 模式应该只返回 warning 患者", () => {
      filter.setMode("warning");
      const result = filter.filterPatients(patients);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("P2");
    });

    it("observation 模式应该只返回 observation 患者", () => {
      filter.setMode("observation");
      const result = filter.filterPatients(patients);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("P3");
    });

    it("normal 模式应该只返回 normal 患者", () => {
      filter.setMode("normal");
      const result = filter.filterPatients(patients);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("P4");
    });
  });

  describe("cycleMode", () => {
    it("应该按 FILTER_MODES 顺序循环切换", () => {
      expect(filter.mode).toBe("all");
      filter.cycleMode();
      expect(filter.mode).toBe("critical");
      filter.cycleMode();
      expect(filter.mode).toBe("warning");
      filter.cycleMode();
      expect(filter.mode).toBe("observation");
      filter.cycleMode();
      expect(filter.mode).toBe("all");
    });

    it("循环切换应该触发 onChange", () => {
      let callCount = 0;
      filter.onChange = () => { callCount++; };
      filter.cycleMode();
      expect(callCount).toBe(1);
    });
  });

  describe("getLabel", () => {
    it("应该返回对应模式的中文标签", () => {
      expect(filter.getLabel()).toBe("全部");
      filter.setMode("critical");
      expect(filter.getLabel()).toBe("仅危急");
      filter.setMode("warning");
      expect(filter.getLabel()).toBe("仅警告");
      filter.setMode("observation");
      expect(filter.getLabel()).toBe("仅观察");
      filter.setMode("normal");
      expect(filter.getLabel()).toBe("仅正常");
    });
  });
});

describe("FILTER_MODES 常量", () => {
  it("应该只包含前四种模式（不含 normal）", () => {
    expect(FILTER_MODES).toEqual(["all", "critical", "warning", "observation"]);
    expect(FILTER_MODES).not.toContain("normal");
  });
});

describe("FILTER_LABELS 常量", () => {
  it("应该为每种模式定义中文标签", () => {
    expect(FILTER_LABELS.all).toBe("全部");
    expect(FILTER_LABELS.critical).toBe("仅危急");
    expect(FILTER_LABELS.warning).toBe("仅警告");
    expect(FILTER_LABELS.observation).toBe("仅观察");
    expect(FILTER_LABELS.normal).toBe("仅正常");
  });
});

describe("FILTER_KEY_LABELS 常量", () => {
  it("应该为 F1-F4 对应的模式定义快捷键标签", () => {
    expect(FILTER_KEY_LABELS.all).toBe("F1");
    expect(FILTER_KEY_LABELS.critical).toBe("F2");
    expect(FILTER_KEY_LABELS.warning).toBe("F3");
    expect(FILTER_KEY_LABELS.observation).toBe("F4");
    expect(FILTER_KEY_LABELS.normal).toBe("");
  });
});