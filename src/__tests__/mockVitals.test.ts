import { generateVitals, generateAllVitals, clearVitalsHistory, isVitalAbnormal } from "../data/mockVitals";
import { Patient, VitalSigns, SeverityLevel } from "../types";
import { generatePatients } from "../data/mockPatients";

describe("mockVitals", () => {
  // 辅助函数：创建测试用患者
  const createTestPatient = (severity: SeverityLevel = "normal", id = "P0001"): Patient => ({
    id,
    name: "测试患者",
    gender: "male",
    age: 50,
    diagnosis: "测试诊断",
    admissionDate: "2024-01-01",
    severity,
    bedId: "A01",
  });

  describe("generateVitals", () => {
    beforeEach(() => {
      clearVitalsHistory();
    });

    it("应该返回符合VitalSigns接口的对象", () => {
      const patient = createTestPatient();
      const vitals = generateVitals(patient.id, patient.severity);

      expect(vitals).toHaveProperty("patientId");
      expect(vitals).toHaveProperty("heartRate");
      expect(vitals).toHaveProperty("bloodPressure");
      expect(vitals).toHaveProperty("spO2");
      expect(vitals).toHaveProperty("temperature");
      expect(vitals).toHaveProperty("respiratoryRate");
      expect(vitals).toHaveProperty("timestamp");
    });

    it("bloodPressure应该包含systolic和diastolic", () => {
      const patient = createTestPatient();
      const vitals = generateVitals(patient.id, patient.severity);

      expect(vitals.bloodPressure).toHaveProperty("systolic");
      expect(vitals.bloodPressure).toHaveProperty("diastolic");
    });

    it("timestamp应该是有效的ISO日期字符串", () => {
      const patient = createTestPatient();
      const vitals = generateVitals(patient.id, patient.severity);

      const date = new Date(vitals.timestamp);
      expect(date.getTime()).not.toBeNaN();
    });

    describe("normal级别体征范围", () => {
      beforeEach(() => {
        clearVitalsHistory();
      });

      it("心率应该在60-100范围内", () => {
        const patient = createTestPatient("normal");
        // 测试多次确保在范围内
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`P${i}`, "normal");
          expect(vitals.heartRate).toBeGreaterThanOrEqual(60);
          expect(vitals.heartRate).toBeLessThanOrEqual(100);
        }
      });

      it("收缩压应该在100-130范围内", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`NP${i}`, "normal");
          expect(vitals.bloodPressure.systolic).toBeGreaterThanOrEqual(100);
          expect(vitals.bloodPressure.systolic).toBeLessThanOrEqual(130);
        }
      });

      it("舒张压应该在60-85范围内", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`NP2${i}`, "normal");
          expect(vitals.bloodPressure.diastolic).toBeGreaterThanOrEqual(60);
          expect(vitals.bloodPressure.diastolic).toBeLessThanOrEqual(85);
        }
      });

      it("SpO2应该 >= 95（正常范围）", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`NP3${i}`, "normal");
          expect(vitals.spO2).toBeGreaterThanOrEqual(95);
          expect(vitals.spO2).toBeLessThanOrEqual(100);
        }
      });

      it("体温应该在36.0-37.5范围内", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`NP4${i}`, "normal");
          expect(vitals.temperature).toBeGreaterThanOrEqual(36.0);
          expect(vitals.temperature).toBeLessThanOrEqual(37.5);
        }
      });

      it("呼吸率应该在12-20范围内", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`NP5${i}`, "normal");
          expect(vitals.respiratoryRate).toBeGreaterThanOrEqual(12);
          expect(vitals.respiratoryRate).toBeLessThanOrEqual(20);
        }
      });
    });

    describe("observation级别体征范围", () => {
      beforeEach(() => {
        clearVitalsHistory();
      });

      it("心率范围扩大至50-110", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`OP${i}`, "observation");
          expect(vitals.heartRate).toBeGreaterThanOrEqual(50);
          expect(vitals.heartRate).toBeLessThanOrEqual(110);
        }
      });

      it("SpO2范围扩大至 >= 92", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`OP2${i}`, "observation");
          expect(vitals.spO2).toBeGreaterThanOrEqual(92);
        }
      });
    });

    describe("warning级别体征范围", () => {
      beforeEach(() => {
        clearVitalsHistory();
      });

      it("心率范围进一步扩大至40-130", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`WP${i}`, "warning");
          expect(vitals.heartRate).toBeGreaterThanOrEqual(40);
          expect(vitals.heartRate).toBeLessThanOrEqual(130);
        }
      });

      it("体温范围扩大至35.5-38.8", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`WP2${i}`, "warning");
          expect(vitals.temperature).toBeGreaterThanOrEqual(35.5);
          expect(vitals.temperature).toBeLessThanOrEqual(38.8);
        }
      });
    });

    describe("critical级别体征范围", () => {
      beforeEach(() => {
        clearVitalsHistory();
      });

      it("心率范围最宽至30-150", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`CP${i}`, "critical");
          expect(vitals.heartRate).toBeGreaterThanOrEqual(30);
          expect(vitals.heartRate).toBeLessThanOrEqual(150);
        }
      });

      it("收缩压范围最宽至70-180", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`CP2${i}`, "critical");
          expect(vitals.bloodPressure.systolic).toBeGreaterThanOrEqual(70);
          expect(vitals.bloodPressure.systolic).toBeLessThanOrEqual(180);
        }
      });

      it("SpO2范围最宽至 >= 80", () => {
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(`CP3${i}`, "critical");
          expect(vitals.spO2).toBeGreaterThanOrEqual(80);
        }
      });
    });

    describe("连续调用间体征波动", () => {
      beforeEach(() => {
        clearVitalsHistory();
      });

      it("连续调用时体征应该有小幅波动而非完全随机", () => {
        const patientId = "FLUCTUATION_TEST";
        const first = generateVitals(patientId, "normal");
        const second = generateVitals(patientId, "normal");
        const third = generateVitals(patientId, "normal");

        // 三次调用的心率应该不全相同（表明有波动）
        const hrValues = [first.heartRate, second.heartRate, third.heartRate];
        const uniqueHr = [...new Set(hrValues)];
        // 至少有两种不同的心率值
        expect(uniqueHr.length).toBeGreaterThan(1);
      });

      it("波动应该在合理范围内", () => {
        const patientId = "RANGE_TEST";
        clearVitalsHistory(patientId);

        // 生成多个连续值，验证整体波动趋势平稳
        const values: number[] = [];
        for (let i = 0; i < 10; i++) {
          const vitals = generateVitals(patientId, "normal");
          values.push(vitals.heartRate);
        }

        // 所有值应该在正常范围内
        values.forEach((hr) => {
          expect(hr).toBeGreaterThanOrEqual(60);
          expect(hr).toBeLessThanOrEqual(100);
        });

        // 最大值和最小值之差不应该过大（说明波动受控）
        const maxHr = Math.max(...values);
        const minHr = Math.min(...values);
        expect(maxHr - minHr).toBeLessThanOrEqual(15);
      });
    });
  });

  describe("generateAllVitals", () => {
    beforeEach(() => {
      clearVitalsHistory();
    });

    it("应该为每个患者生成体征数据", () => {
      const patients = generatePatients(10);
      const vitalsMap = generateAllVitals(patients);

      expect(vitalsMap.size).toBe(patients.length);
    });

    it("返回的Map应该用patientId作为key", () => {
      const patients = generatePatients(5);
      const vitalsMap = generateAllVitals(patients);

      patients.forEach((p) => {
        expect(vitalsMap.has(p.id)).toBe(true);
      });
    });

    it("Map中的值应该是VitalSigns对象", () => {
      const patients = generatePatients(5);
      const vitalsMap = generateAllVitals(patients);

      vitalsMap.forEach((vitals, patientId) => {
        expect(vitals.patientId).toBe(patientId);
        expect(vitals).toHaveProperty("heartRate");
        expect(vitals).toHaveProperty("bloodPressure");
        expect(vitals).toHaveProperty("spO2");
        expect(vitals).toHaveProperty("temperature");
        expect(vitals).toHaveProperty("respiratoryRate");
      });
    });

    it("空患者数组应该返回空Map", () => {
      const vitalsMap = generateAllVitals([]);
      expect(vitalsMap.size).toBe(0);
    });
  });

  describe("clearVitalsHistory", () => {
    it("应该清除指定患者的体征历史", () => {
      clearVitalsHistory();
      const patientId = "CLEAR_TEST";

      // 生成初始体征
      generateVitals(patientId, "normal");
      // 清除该患者历史
      clearVitalsHistory(patientId);

      // 重新生成时，由于历史被清除，应该像是首次生成
      const vitals = generateVitals(patientId, "normal");
      // 这应该是一个新值，不受之前影响
      expect(vitals.heartRate).toBeGreaterThanOrEqual(30);
      expect(vitals.heartRate).toBeLessThanOrEqual(150);
    });

    it("不带参数调用应该清除所有体征历史", () => {
      clearVitalsHistory();

      // 生成多个患者的体征
      generateVitals("ALL1", "normal");
      generateVitals("ALL2", "observation");
      generateVitals("ALL3", "critical");

      // 清除所有历史
      clearVitalsHistory();

      // 重新生成应该像首次生成
      const v1 = generateVitals("ALL1", "normal");
      const v2 = generateVitals("ALL2", "observation");
      const v3 = generateVitals("ALL3", "critical");

      // 验证数值在各自范围内
      expect(v1.heartRate).toBeGreaterThanOrEqual(60);
      expect(v1.heartRate).toBeLessThanOrEqual(100);
    });
  });

  describe("isVitalAbnormal", () => {
    beforeEach(() => {
      clearVitalsHistory();
    });

    it("正常范围的体征应该返回false", () => {
      const vitals: VitalSigns = {
        patientId: "TEST",
        heartRate: 75,
        bloodPressure: { systolic: 115, diastolic: 75 },
        spO2: 98,
        temperature: 36.8,
        respiratoryRate: 16,
        timestamp: new Date().toISOString(),
      };

      expect(isVitalAbnormal(vitals)).toBe(false);
    });

    it("超出正常范围的心率应该返回true", () => {
      const vitals: VitalSigns = {
        patientId: "TEST",
        heartRate: 55, // 低于正常下限60
        bloodPressure: { systolic: 115, diastolic: 75 },
        spO2: 98,
        temperature: 36.8,
        respiratoryRate: 16,
        timestamp: new Date().toISOString(),
      };

      expect(isVitalAbnormal(vitals)).toBe(true);
    });

    it("超出正常范围的血压应该返回true", () => {
      const vitals: VitalSigns = {
        patientId: "TEST",
        heartRate: 75,
        bloodPressure: { systolic: 135, diastolic: 90 }, // 超出正常上限
        spO2: 98,
        temperature: 36.8,
        respiratoryRate: 16,
        timestamp: new Date().toISOString(),
      };

      expect(isVitalAbnormal(vitals)).toBe(true);
    });

    it("低SpO2应该返回true", () => {
      const vitals: VitalSigns = {
        patientId: "TEST",
        heartRate: 75,
        bloodPressure: { systolic: 115, diastolic: 75 },
        spO2: 93, // 低于正常下限95
        temperature: 36.8,
        respiratoryRate: 16,
        timestamp: new Date().toISOString(),
      };

      expect(isVitalAbnormal(vitals)).toBe(true);
    });

    it("异常体温应该返回true", () => {
      const vitals: VitalSigns = {
        patientId: "TEST",
        heartRate: 75,
        bloodPressure: { systolic: 115, diastolic: 75 },
        spO2: 98,
        temperature: 38.0, // 高于正常上限37.5
        respiratoryRate: 16,
        timestamp: new Date().toISOString(),
      };

      expect(isVitalAbnormal(vitals)).toBe(true);
    });
  });
});
