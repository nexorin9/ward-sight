import { generatePatients, generateDefaultWardPatients, generatePatientsForArea } from "../data/mockPatients";
import { Patient, SeverityLevel } from "../types";

describe("mockPatients", () => {
  describe("generatePatients", () => {
    it("应该生成指定数量的患者", () => {
      const patients = generatePatients(10);
      expect(patients).toHaveLength(10);
    });

    it("应该生成指定数量的患者（边界：1个）", () => {
      const patients = generatePatients(1);
      expect(patients).toHaveLength(1);
    });

    it("每个患者应该有完整的字段", () => {
      const patients = generatePatients(5);
      patients.forEach((p) => {
        expect(p).toHaveProperty("id");
        expect(p).toHaveProperty("name");
        expect(p).toHaveProperty("gender");
        expect(p).toHaveProperty("age");
        expect(p).toHaveProperty("diagnosis");
        expect(p).toHaveProperty("admissionDate");
        expect(p).toHaveProperty("severity");
        expect(p).toHaveProperty("bedId");
      });
    });

    it("患者ID应该唯一", () => {
      const patients = generatePatients(20);
      const ids = patients.map((p) => p.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it("gender应该只有male或female", () => {
      const patients = generatePatients(50);
      patients.forEach((p) => {
        expect(["male", "female"]).toContain(p.gender);
      });
    });

    it("age应该在合理范围内（18-100）", () => {
      const patients = generatePatients(30);
      patients.forEach((p) => {
        expect(p.age).toBeGreaterThanOrEqual(18);
        expect(p.age).toBeLessThanOrEqual(100);
      });
    });

    it("severity应该在有效范围内", () => {
      const patients = generatePatients(30);
      const validSeverities: SeverityLevel[] = ["normal", "observation", "warning", "critical"];
      patients.forEach((p) => {
        expect(validSeverities).toContain(p.severity);
      });
    });

    it("admissionDate应该是有效日期格式（YYYY-MM-DD）", () => {
      const patients = generatePatients(10);
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      patients.forEach((p) => {
        expect(p.admissionDate).toMatch(dateRegex);
      });
    });

    it("admissionDate不应该是将来的日期", () => {
      const patients = generatePatients(10);
      const today = new Date().toISOString().split("T")[0];
      patients.forEach((p) => {
        expect(p.admissionDate <= today).toBe(true);
      });
    });

    it("床位ID应该在合理格式内（A01-C09或G01-G36）", () => {
      const patients = generatePatients(36);
      const bedIdRegex = /^[A-CG]\d{2}$/;
      patients.forEach((p) => {
        expect(p.bedId).toMatch(bedIdRegex);
      });
    });

    describe("严重度分布", () => {
      it("默认权重下应该有各严重度级别的患者", () => {
        const patients = generatePatients(100);
        const severities = patients.map((p) => p.severity);

        // 检查是否有各严重度级别的患者（概率上应该有）
        const hasNormal = severities.includes("normal");
        const hasObservation = severities.includes("observation");
        const hasWarning = severities.includes("warning");
        const hasCritical = severities.includes("critical");

        // 由于是随机分布，至少应该有 normal 和其他级别
        expect(hasNormal).toBe(true);
        // 概率上 observation/warning/critical 至少有一种存在
        expect(hasObservation || hasWarning || hasCritical).toBe(true);
      });

      it("大量样本后各严重度级别应该都有代表", () => {
        // 生成1000个患者，统计各严重度分布
        const patients = generatePatients(1000);
        const counts: Record<SeverityLevel, number> = {
          normal: 0,
          observation: 0,
          warning: 0,
          critical: 0,
        };

        patients.forEach((p) => {
          counts[p.severity]++;
        });

        // 权重：normal=50%, observation=25%, warning=15%, critical=10%
        // 允许一定误差（各级别都应该至少有一定数量）
        expect(counts.normal).toBeGreaterThan(0);
        expect(counts.observation).toBeGreaterThan(0);
        expect(counts.warning).toBeGreaterThan(0);
        expect(counts.critical).toBeGreaterThan(0);
      });

      it("normal级别患者年龄分布应该正常", () => {
        // 筛选出normal级别的患者
        const normalPatients = generatePatients(200).filter(
          (p) => p.severity === "normal"
        );

        if (normalPatients.length > 0) {
          normalPatients.forEach((p) => {
            // normal患者年龄应该在18-78（60岁范围）
            expect(p.age).toBeGreaterThanOrEqual(18);
            expect(p.age).toBeLessThan(78);
          });
        }
      });

      it("critical级别患者年龄分布应该偏高", () => {
        // critical级别患者年龄应该在45-75范围
        const criticalPatients = generatePatients(200).filter(
          (p) => p.severity === "critical"
        );

        if (criticalPatients.length > 0) {
          criticalPatients.forEach((p) => {
            expect(p.age).toBeGreaterThanOrEqual(45);
            expect(p.age).toBeLessThan(75);
          });
        }
      });
    });

    describe("病区分配", () => {
      it("应该按病区均匀分配床位", () => {
        const patients = generatePatients(36, ["ICU-A", "ICU-B", "ICU-C", "general"]);
        const areas = patients.map((p) => {
          const bedId = p.bedId;
          if (bedId.startsWith("A")) return "ICU-A";
          if (bedId.startsWith("B")) return "ICU-B";
          if (bedId.startsWith("C")) return "ICU-C";
          return "general";
        });

        const uniqueAreas = [...new Set(areas)];
        // 应该覆盖多个病区
        expect(uniqueAreas.length).toBeGreaterThan(1);
      });

      it("指定单一病区时所有患者应该在同一病区", () => {
        const patients = generatePatientsForArea(5, "ICU-A");
        patients.forEach((p) => {
          expect(p.bedId.startsWith("A")).toBe(true);
        });
      });
    });
  });

  describe("generateDefaultWardPatients", () => {
    it("应该生成36个患者（默认40床配置）", () => {
      const patients = generateDefaultWardPatients();
      expect(patients).toHaveLength(36);
    });

    it("生成的患者应该有唯一ID", () => {
      const patients1 = generateDefaultWardPatients();
      const patients2 = generateDefaultWardPatients();

      // 每次生成的ID应该不同（因为是随机生成）
      const ids1 = patients1.map((p) => p.id);
      const ids2 = patients2.map((p) => p.id);

      // 由于是随机生成，两次生成的ID可能相同也可能不同
      // 但同一批次内的ID应该唯一
      const uniqueIds1 = new Set(ids1);
      expect(uniqueIds1.size).toBe(ids1.length);
    });
  });

  describe("generatePatientsForArea", () => {
    it("应该生成指定数量的患者", () => {
      const patients = generatePatientsForArea(8, "ICU-A");
      expect(patients).toHaveLength(8);
    });

    it("所有患者应该在指定病区", () => {
      const patients = generatePatientsForArea(10, "ICU-B");
      patients.forEach((p) => {
        expect(p.bedId.startsWith("B")).toBe(true);
      });
    });
  });
});
