import {
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  EMPTY_BED_COLOR,
  ALERT_SEVERITY_COLORS,
  ALERT_SEVERITY_LABELS,
  NORMAL_COLOR,
  ABNORMAL_COLOR,
  HIGHLIGHT_STYLE,
  FOCUS_BORDER_COLOR,
  NIGHT_SEVERITY_COLORS,
  NIGHT_ALERT_SEVERITY_COLORS,
  NIGHT_EMPTY_BED_COLOR,
  DAY_THEME,
  NIGHT_THEME,
  getColorTheme,
  setColorTheme,
  fg,
  fgClose,
  colorize,
  severityBadge,
  alertSeverityTag,
  bedTag,
  highlightWrap,
  highlightIf,
} from "../colors";
import type { SeverityLevel, AlertSeverity } from "../../types";

describe("colors", () => {
  describe("SEVERITY_COLORS", () => {
    it("应该为每种严重度定义颜色", () => {
      expect(SEVERITY_COLORS).toHaveProperty("critical");
      expect(SEVERITY_COLORS).toHaveProperty("warning");
      expect(SEVERITY_COLORS).toHaveProperty("observation");
      expect(SEVERITY_COLORS).toHaveProperty("normal");
    });

    it("危急应该是红色", () => {
      expect(SEVERITY_COLORS.critical).toBe("red");
    });

    it("警告应该是黄色", () => {
      expect(SEVERITY_COLORS.warning).toBe("yellow");
    });

    it("观察应该是青色", () => {
      expect(SEVERITY_COLORS.observation).toBe("cyan");
    });

    it("正常应该是绿色", () => {
      expect(SEVERITY_COLORS.normal).toBe("green");
    });
  });

  describe("SEVERITY_LABELS", () => {
    it("应该为每种严重度定义中文标签", () => {
      expect(SEVERITY_LABELS.critical).toBe("危急");
      expect(SEVERITY_LABELS.warning).toBe("警告");
      expect(SEVERITY_LABELS.observation).toBe("观察");
      expect(SEVERITY_LABELS.normal).toBe("正常");
    });
  });

  describe("EMPTY_BED_COLOR", () => {
    it("空床颜色应该是灰色", () => {
      expect(EMPTY_BED_COLOR).toBe("gray");
    });
  });

  describe("ALERT_SEVERITY_COLORS", () => {
    it("应该为每种告警级别定义颜色", () => {
      expect(ALERT_SEVERITY_COLORS).toHaveProperty("critical");
      expect(ALERT_SEVERITY_COLORS).toHaveProperty("warning");
      expect(ALERT_SEVERITY_COLORS).toHaveProperty("info");
    });

    it("严重告警应该是红色", () => {
      expect(ALERT_SEVERITY_COLORS.critical).toBe("red");
    });
  });

  describe("ALERT_SEVERITY_LABELS", () => {
    it("应该为每种告警级别定义短标签", () => {
      expect(ALERT_SEVERITY_LABELS.critical).toBe("CRIT");
      expect(ALERT_SEVERITY_LABELS.warning).toBe("WARN");
      expect(ALERT_SEVERITY_LABELS.info).toBe("INFO");
    });
  });

  describe("NORMAL_COLOR and ABNORMAL_COLOR", () => {
    it("正常颜色应该是绿色", () => {
      expect(NORMAL_COLOR).toBe("green");
    });

    it("异常颜色应该是红色", () => {
      expect(ABNORMAL_COLOR).toBe("red");
    });
  });

  describe("HIGHLIGHT_STYLE and FOCUS_BORDER_COLOR", () => {
    it("高亮样式应该是 inverse", () => {
      expect(HIGHLIGHT_STYLE).toBe("inverse");
    });

    it("聚焦边框颜色应该是黄色", () => {
      expect(FOCUS_BORDER_COLOR).toBe("yellow");
    });
  });

  describe("NIGHT_SEVERITY_COLORS", () => {
    it("夜间模式严重度颜色应该是低饱和度的变体", () => {
      expect(NIGHT_SEVERITY_COLORS).toHaveProperty("critical");
      expect(NIGHT_SEVERITY_COLORS).toHaveProperty("warning");
      expect(NIGHT_SEVERITY_COLORS).toHaveProperty("observation");
      expect(NIGHT_SEVERITY_COLORS).toHaveProperty("normal");
    });

    it("夜间红色应该使用十六进制格式", () => {
      expect(NIGHT_SEVERITY_COLORS.critical).toMatch(/^#[0-9a-f]{6}$/);
    });
  });

  describe("NIGHT_ALERT_SEVERITY_COLORS", () => {
    it("夜间告警颜色应该与严重度对应", () => {
      expect(NIGHT_ALERT_SEVERITY_COLORS.critical).toMatch(/^#[0-9a-f]{6}$/);
      expect(NIGHT_ALERT_SEVERITY_COLORS.warning).toMatch(/^#[0-9a-f]{6}$/);
      expect(NIGHT_ALERT_SEVERITY_COLORS.info).toMatch(/^#[0-9a-f]{6}$/);
    });
  });

  describe("NIGHT_EMPTY_BED_COLOR", () => {
    it("夜间空床颜色应该是深灰色", () => {
      expect(NIGHT_EMPTY_BED_COLOR).toMatch(/^#[0-9a-f]{6}$/);
    });
  });

  describe("DAY_THEME", () => {
    it("日间主题应该包含所有必要字段", () => {
      expect(DAY_THEME).toHaveProperty("severity");
      expect(DAY_THEME).toHaveProperty("alert");
      expect(DAY_THEME).toHaveProperty("emptyBed");
      expect(DAY_THEME).toHaveProperty("normal");
      expect(DAY_THEME).toHaveProperty("abnormal");
      expect(DAY_THEME).toHaveProperty("focusBorder");
      expect(DAY_THEME).toHaveProperty("headerBg");
      expect(DAY_THEME).toHaveProperty("bodyBg");
      expect(DAY_THEME).toHaveProperty("footerBg");
    });

    it("日间主题头部背景应该是蓝色", () => {
      expect(DAY_THEME.headerBg).toBe("blue");
    });

    it("日间主题主体背景应该是黑色", () => {
      expect(DAY_THEME.bodyBg).toBe("black");
    });
  });

  describe("NIGHT_THEME", () => {
    it("夜间主题背景色应该是暗色系", () => {
      expect(NIGHT_THEME.headerBg).toBe("#0d1117");
      expect(NIGHT_THEME.bodyBg).toBe("#0a0e14");
      expect(NIGHT_THEME.footerBg).toBe("#0d1117");
    });

    it("夜间主题前景色应该是浅灰色", () => {
      expect(NIGHT_THEME.headerFg).toBe("#c9d1d9");
      expect(NIGHT_THEME.bodyFg).toBe("#c9d1d9");
      expect(NIGHT_THEME.footerFg).toBe("#c9d1d9");
    });
  });

  describe("getColorTheme / setColorTheme", () => {
    it("默认应该返回日间主题", () => {
      const theme = getColorTheme();
      expect(theme).toBe(DAY_THEME);
    });

    it("setColorTheme 应该改变当前主题", () => {
      setColorTheme(NIGHT_THEME);
      expect(getColorTheme()).toBe(NIGHT_THEME);
      // 恢复日间主题
      setColorTheme(DAY_THEME);
      expect(getColorTheme()).toBe(DAY_THEME);
    });
  });

  describe("fg", () => {
    it("应该生成 blessed 前景色 tag", () => {
      expect(fg("red")).toBe("{red-fg}");
      expect(fg("blue")).toBe("{blue-fg}");
    });
  });

  describe("fgClose", () => {
    it("应该生成 blessed 前景色关闭 tag", () => {
      expect(fgClose("red")).toBe("{/red-fg}");
      expect(fgClose("blue")).toBe("{/blue-fg}");
    });
  });

  describe("colorize", () => {
    it("应该生成带颜色的文本段落", () => {
      const result = colorize("危急", "red");
      expect(result).toBe("{red-fg}危急{/red-fg}");
    });

    it("应该支持不同颜色", () => {
      const result = colorize("正常", "green");
      expect(result).toBe("{green-fg}正常{/green-fg}");
    });
  });

  describe("severityBadge", () => {
    it("应该为危急生成红色标记", () => {
      const badge = severityBadge("critical");
      expect(badge).toContain("{red-fg}");
      expect(badge).toContain("危急");
    });

    it("应该为警告生成黄色标记", () => {
      const badge = severityBadge("warning");
      expect(badge).toContain("{yellow-fg}");
      expect(badge).toContain("警告");
    });

    it("应该为观察生成青色标记", () => {
      const badge = severityBadge("observation");
      expect(badge).toContain("{cyan-fg}");
      expect(badge).toContain("观察");
    });

    it("应该为正常生成绿色标记", () => {
      const badge = severityBadge("normal");
      expect(badge).toContain("{green-fg}");
      expect(badge).toContain("正常");
    });

    it("所有严重度都应该有图标", () => {
      const severities: SeverityLevel[] = ["critical", "warning", "observation", "normal"];
      for (const s of severities) {
        const badge = severityBadge(s);
        expect(badge).toMatch(/●/);
      }
    });
  });

  describe("alertSeverityTag", () => {
    it("应该为严重告警生成带闪烁的标签", () => {
      const tag = alertSeverityTag("critical");
      expect(tag.open).toContain("{red-fg}");
      expect(tag.open).toContain("{blink}");
      expect(tag.close).toContain("{/blink}");
      expect(tag.close).toContain("{/red-fg}");
      expect(tag.label).toBe("CRIT");
    });

    it("应该为警告生成不带闪烁的标签", () => {
      const tag = alertSeverityTag("warning");
      expect(tag.open).toContain("{yellow-fg}");
      expect(tag.open).not.toContain("{blink}");
      expect(tag.label).toBe("WARN");
    });

    it("应该为信息生成白色标签", () => {
      const tag = alertSeverityTag("info");
      expect(tag.open).toContain("{white-fg}");
      expect(tag.label).toBe("INFO");
    });
  });

  describe("bedTag", () => {
    it("空床应该返回灰色标签", () => {
      const result = bedTag("empty");
      expect(result.tag).toContain("{gray-fg}");
      expect(result.name).toBe("gray");
    });

    it("危急患者床位应该返回红色标签", () => {
      const result = bedTag("critical");
      expect(result.tag).toContain("{red-fg}");
      expect(result.name).toBe("red");
    });

    it("正常患者床位应该返回绿色标签", () => {
      const result = bedTag("normal");
      expect(result.tag).toContain("{green-fg}");
      expect(result.name).toBe("green");
    });
  });

  describe("highlightWrap", () => {
    it("应该用 inverse 样式包裹文本", () => {
      const result = highlightWrap("选中项");
      expect(result).toBe("{inverse}选中项{/inverse}");
    });
  });

  describe("highlightIf", () => {
    it("选中时应该高亮", () => {
      const result = highlightIf("选中项", true);
      expect(result).toBe("{inverse}选中项{/inverse}");
    });

    it("未选中时应该返回原文", () => {
      const result = highlightIf("未选中项", false);
      expect(result).toBe("未选中项");
    });
  });
});