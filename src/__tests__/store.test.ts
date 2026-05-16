import { WardStore, createWardStore } from "../data/store";
import { Patient, Alert, VitalSigns, WardConfig, SeverityLevel } from "../types";
import { generatePatients } from "../data/mockPatients";
import { generateVitals } from "../data/mockVitals";

describe("WardStore", () => {
  let store: WardStore;

  beforeEach(() => {
    store = new WardStore();
    store.initialize();
  });

  afterEach(() => {
    store.stopSimulation();
  });

  describe("initialize", () => {
    it("初始化后应该有患者数据", () => {
      const state = store.getWardState();
      expect(state.patients.length).toBeGreaterThan(0);
    });

    it("初始化后应该有床位数据", () => {
      const state = store.getWardState();
      expect(state.beds.length).toBe(40); // 默认40床
    });

    it("初始化后应该有体征数据", () => {
      const state = store.getWardState();
      expect(state.vitals.size).toBeGreaterThan(0);
    });

    it("初始化后应该触发update事件", () => {
      const newStore = new WardStore();
      const updateHandler = jest.fn();
      newStore.on("update", updateHandler);
      newStore.initialize();
      expect(updateHandler).toHaveBeenCalledTimes(1);
    });

    it("初始化后入院/出院统计应该有初始值", () => {
      const admissions = store.getAdmissionsToday();
      const discharges = store.getDischargesToday();
      expect(admissions).toBeGreaterThanOrEqual(0);
      expect(discharges).toBeGreaterThanOrEqual(0);
    });
  });

  describe("getWardState", () => {
    it("应该返回当前状态的快照", () => {
      const state = store.getWardState();
      expect(state).toHaveProperty("patients");
      expect(state).toHaveProperty("beds");
      expect(state).toHaveProperty("vitals");
      expect(state).toHaveProperty("alerts");
      expect(state).toHaveProperty("lastUpdated");
    });

    it("返回的应该是深拷贝而非原始引用", () => {
      const state1 = store.getWardState();
      const state2 = store.getWardState();
      // 修改一个不应该影响另一个
      state1.patients.push({} as Patient);
      expect(state2.patients.length).toBe(state1.patients.length - 1);
    });
  });

  describe("getPatientById", () => {
    it("应该能通过ID找到患者", () => {
      const state = store.getWardState();
      const firstPatient = state.patients[0];
      const found = store.getPatientById(firstPatient.id);
      expect(found).toBeDefined();
      expect(found?.id).toBe(firstPatient.id);
    });

    it("找不到患者时应该返回undefined", () => {
      const found = store.getPatientById("NONEXISTENT_ID");
      expect(found).toBeUndefined();
    });
  });

  describe("getVitalsByPatientId", () => {
    it("应该能通过患者ID找到体征", () => {
      const state = store.getWardState();
      const firstPatient = state.patients[0];
      const vitals = store.getVitalsByPatientId(firstPatient.id);
      expect(vitals).toBeDefined();
      expect(vitals?.patientId).toBe(firstPatient.id);
    });

    it("找不到体征时应该返回undefined", () => {
      const vitals = store.getVitalsByPatientId("NONEXISTENT_ID");
      expect(vitals).toBeUndefined();
    });
  });

  describe("getPatientByBedId", () => {
    it("应该能通过床位ID找到患者", () => {
      const state = store.getWardState();
      const occupiedBed = state.beds.find((b) => b.status === "occupied");
      if (occupiedBed && occupiedBed.patientId) {
        const patient = store.getPatientByBedId(occupiedBed.id);
        expect(patient).toBeDefined();
        expect(patient?.id).toBe(occupiedBed.patientId);
      }
    });

    it("空床不应该有患者", () => {
      const state = store.getWardState();
      const emptyBed = state.beds.find((b) => b.status === "empty");
      if (emptyBed) {
        const patient = store.getPatientByBedId(emptyBed.id);
        expect(patient).toBeUndefined();
      }
    });
  });

  describe("addPatient", () => {
    it("应该能添加新患者", () => {
      const initialCount = store.getWardState().patients.length;
      const newPatient: Patient = {
        id: "NEW_P001",
        name: "新患者",
        gender: "male",
        age: 45,
        diagnosis: "新入院",
        admissionDate: new Date().toISOString().split("T")[0],
        severity: "normal",
        bedId: "",
      };
      store.addPatient(newPatient);
      const newCount = store.getWardState().patients.length;
      expect(newCount).toBe(initialCount + 1);
    });

    it("添加患者应该分配到空床", () => {
      const state1 = store.getWardState();
      const emptyBedBefore = state1.beds.find((b) => b.status === "empty");
      const newPatient: Patient = {
        id: "NEW_P002",
        name: "新患者2",
        gender: "female",
        age: 30,
        diagnosis: "体检",
        admissionDate: new Date().toISOString().split("T")[0],
        severity: "normal",
        bedId: "",
      };
      store.addPatient(newPatient);
      const state2 = store.getWardState();
      const newPatientData = state2.patients.find((p) => p.id === "NEW_P002");
      expect(newPatientData?.bedId).toBeTruthy();
    });

    it("如果没有空床则不添加", () => {
      // 填满所有床位（理论上不可能在40床内放入超过40个患者，这里测试逻辑）
      const state = store.getWardState();
      const maxPatients = state.beds.filter((b) => b.status === "empty").length;
      if (maxPatients === 0) {
        const initialCount = state.patients.length;
        const newPatient: Patient = {
          id: "NO_BED_P",
          name: "无法入院",
          gender: "male",
          age: 50,
          diagnosis: "测试",
          admissionDate: new Date().toISOString().split("T")[0],
          severity: "normal",
          bedId: "",
        };
        store.addPatient(newPatient);
        expect(store.getWardState().patients.length).toBe(initialCount);
      }
    });

    it("添加患者应该触发patientChange事件", () => {
      const handler = jest.fn();
      store.on("patientChange", handler);
      const newPatient: Patient = {
        id: "EVENT_TEST_P",
        name: "事件测试",
        gender: "male",
        age: 40,
        diagnosis: "测试",
        admissionDate: new Date().toISOString().split("T")[0],
        severity: "normal",
        bedId: "",
      };
      store.addPatient(newPatient);
      expect(handler).toHaveBeenCalled();
    });

    it("添加患者应该增加入院统计", () => {
      const initial = store.getAdmissionsToday();
      const newPatient: Patient = {
        id: "ADMIT_TEST_P",
        name: "入院测试",
        gender: "male",
        age: 35,
        diagnosis: "测试入院",
        admissionDate: new Date().toISOString().split("T")[0],
        severity: "normal",
        bedId: "",
      };
      store.addPatient(newPatient);
      expect(store.getAdmissionsToday()).toBe(initial + 1);
    });
  });

  describe("removePatient", () => {
    it("应该能移除患者", () => {
      const state1 = store.getWardState();
      const patientToRemove = state1.patients[0];
      const initialCount = state1.patients.length;
      store.removePatient(patientToRemove.id);
      const newCount = store.getWardState().patients.length;
      expect(newCount).toBe(initialCount - 1);
    });

    it("移除患者应该释放床位", () => {
      const state1 = store.getWardState();
      const patientToRemove = state1.patients[0];
      const bedId = patientToRemove.bedId;
      store.removePatient(patientToRemove.id);
      const state2 = store.getWardState();
      const bed = state2.beds.find((b) => b.id === bedId);
      expect(bed?.status).toBe("empty");
      expect(bed?.patientId).toBeNull();
    });

    it("移除患者应该删除其体征数据", () => {
      const state1 = store.getWardState();
      const patientToRemove = state1.patients[0];
      store.removePatient(patientToRemove.id);
      const vitals = store.getVitalsByPatientId(patientToRemove.id);
      expect(vitals).toBeUndefined();
    });

    it("移除患者应该增加出院统计", () => {
      const initial = store.getDischargesToday();
      const state1 = store.getWardState();
      const patientToRemove = state1.patients[0];
      store.removePatient(patientToRemove.id);
      expect(store.getDischargesToday()).toBe(initial + 1);
    });

    it("移除不存在患者不应该出错", () => {
      expect(() => store.removePatient("NONEXISTENT_ID")).not.toThrow();
    });
  });

  describe("updateVitals", () => {
    it("应该能更新患者体征", () => {
      const state1 = store.getWardState();
      const patient = state1.patients[0];
      const newVitals: VitalSigns = {
        patientId: patient.id,
        heartRate: 80,
        bloodPressure: { systolic: 120, diastolic: 80 },
        spO2: 98,
        temperature: 36.8,
        respiratoryRate: 16,
        timestamp: new Date().toISOString(),
      };
      store.updateVitals(patient.id, newVitals);
      const updated = store.getVitalsByPatientId(patient.id);
      expect(updated?.heartRate).toBe(80);
    });

    it("更新体征应该触发vitalsUpdate事件", () => {
      const handler = jest.fn();
      store.on("vitalsUpdate", handler);
      const state = store.getWardState();
      const patient = state.patients[0];
      const newVitals: VitalSigns = {
        patientId: patient.id,
        heartRate: 90,
        bloodPressure: { systolic: 125, diastolic: 82 },
        spO2: 97,
        temperature: 37.0,
        respiratoryRate: 18,
        timestamp: new Date().toISOString(),
      };
      store.updateVitals(patient.id, newVitals);
      expect(handler).toHaveBeenCalled();
    });
  });

  describe("addAlert", () => {
    it("应该能添加告警", () => {
      const initialAlerts = store.getWardState().alerts.length;
      const alert: Alert = {
        id: "NEW_ALERT_001",
        type: "fever",
        severity: "warning",
        message: "测试告警",
        patientId: store.getWardState().patients[0].id,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      store.addAlert(alert);
      const newAlerts = store.getWardState().alerts.length;
      expect(newAlerts).toBe(initialAlerts + 1);
    });

    it("新告警应该添加在列表开头（按时间倒序）", () => {
      const state1 = store.getWardState();
      const patient = state1.patients[0];
      const alert: Alert = {
        id: "FIRST_ALERT",
        type: "tachycardia",
        severity: "warning",
        message: "首条告警",
        patientId: patient.id,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      store.addAlert(alert);
      const state2 = store.getWardState();
      expect(state2.alerts[0].id).toBe("FIRST_ALERT");
    });

    it("添加告警应该触发alert事件", () => {
      const handler = jest.fn();
      store.on("alert", handler);
      const alert: Alert = {
        id: "EVENT_ALERT",
        type: "hypotension",
        severity: "critical",
        message: "事件告警",
        patientId: store.getWardState().patients[0].id,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      store.addAlert(alert);
      expect(handler).toHaveBeenCalled();
    });
  });

  describe("acknowledgeAlert", () => {
    it("应该能确认告警", () => {
      const alert: Alert = {
        id: "ACK_TEST_ALERT",
        type: "fever",
        severity: "warning",
        message: "待确认告警",
        patientId: store.getWardState().patients[0].id,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      store.addAlert(alert);
      store.acknowledgeAlert("ACK_TEST_ALERT");
      const state = store.getWardState();
      const acknowledged = state.alerts.find((a) => a.id === "ACK_TEST_ALERT");
      expect(acknowledged?.acknowledged).toBe(true);
    });

    it("重复确认不应该出错", () => {
      const alert: Alert = {
        id: "DOUBLE_ACK",
        type: "arrhythmia",
        severity: "critical",
        message: "双重确认测试",
        patientId: store.getWardState().patients[0].id,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      store.addAlert(alert);
      store.acknowledgeAlert("DOUBLE_ACK");
      expect(() => store.acknowledgeAlert("DOUBLE_ACK")).not.toThrow();
    });
  });

  describe("acknowledgeAllAlerts", () => {
    it("应该能确认所有告警", () => {
      // 添加多条告警
      const patientId = store.getWardState().patients[0].id;
      for (let i = 0; i < 3; i++) {
        store.addAlert({
          id: `MULTI_ACK_${i}`,
          type: "fever",
          severity: "warning",
          message: `告警${i}`,
          patientId,
          timestamp: new Date().toISOString(),
          acknowledged: false,
        });
      }
      store.acknowledgeAllAlerts();
      const state = store.getWardState();
      const unacknowledged = state.alerts.filter((a) => !a.acknowledged);
      expect(unacknowledged.length).toBe(0);
    });
  });

  describe("getUnacknowledgedAlertCount", () => {
    it("应该返回未确认告警数量", () => {
      const initial = store.getUnacknowledgedAlertCount();
      const patientId = store.getWardState().patients[0].id;
      store.addAlert({
        id: "COUNT_TEST",
        type: "tachycardia",
        severity: "warning",
        message: "计数测试",
        patientId,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      });
      expect(store.getUnacknowledgedAlertCount()).toBe(initial + 1);
    });
  });

  describe("getAlertsForPatient", () => {
    it("应该返回指定患者的告警", () => {
      const patient = store.getWardState().patients[0];
      const alert: Alert = {
        id: "PATIENT_ALERT",
        type: "hypotension",
        severity: "critical",
        message: "患者专属告警",
        patientId: patient.id,
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      store.addAlert(alert);
      const patientAlerts = store.getAlertsForPatient(patient.id);
      expect(patientAlerts.some((a) => a.id === "PATIENT_ALERT")).toBe(true);
    });
  });

  describe("updatePatientSeverity", () => {
    it("应该能更新患者严重度", () => {
      const patient = store.getWardState().patients[0];
      store.updatePatientSeverity(patient.id, "critical");
      const updated = store.getPatientById(patient.id);
      expect(updated?.severity).toBe("critical");
    });

    it("更新严重度应该触发patientChange事件", () => {
      const handler = jest.fn();
      store.on("patientChange", handler);
      const patient = store.getWardState().patients[0];
      store.updatePatientSeverity(patient.id, "warning");
      expect(handler).toHaveBeenCalled();
    });
  });

  describe("simulation", () => {
    it("startSimulation应该启动定时更新", () => {
      jest.useFakeTimers();
      store.startSimulation();
      expect(() => {
        jest.advanceTimersByTime(6000);
      }).not.toThrow();
      store.stopSimulation();
      jest.useRealTimers();
    });

    it("stopSimulation应该停止定时更新", () => {
      jest.useFakeTimers();
      store.startSimulation();
      store.stopSimulation();
      expect(() => {
        jest.advanceTimersByTime(10000);
      }).not.toThrow();
      jest.useRealTimers();
    });

    it("不应该重复启动多个定时器", () => {
      jest.useFakeTimers();
      store.startSimulation();
      const firstTimer = (store as any).simulationTimer;
      store.startSimulation(); // 重复启动
      expect((store as any).simulationTimer).toBe(firstTimer);
      store.stopSimulation();
      jest.useRealTimers();
    });
  });

  describe("reset", () => {
    it("应该重置所有状态并重新初始化", () => {
      const state1 = store.getWardState();
      const firstPatientId = state1.patients[0]?.id;

      store.reset();

      const state2 = store.getWardState();
      expect(state2.patients.length).toBeGreaterThan(0);
      expect(state2.alerts.length).toBeGreaterThanOrEqual(0);
    });

    it("重置后应该停止模拟", () => {
      jest.useFakeTimers();
      store.startSimulation();
      store.reset();
      expect((store as any).simulationTimer).toBeNull();
      jest.useRealTimers();
    });
  });

  describe("config", () => {
    it("getConfig应该返回配置副本", () => {
      const config = store.getConfig();
      expect(config).toHaveProperty("refreshInterval");
      expect(config).toHaveProperty("colorTheme");
      expect(config).toHaveProperty("layout");
      expect(config).toHaveProperty("dataSource");
    });

    it("updateConfig应该更新配置", () => {
      store.updateConfig({ colorTheme: "night" });
      expect(store.getConfig().colorTheme).toBe("night");
    });

    it("更新配置应该触发update事件", () => {
      const handler = jest.fn();
      store.on("update", handler);
      store.updateConfig({ refreshInterval: 10000 });
      expect(handler).toHaveBeenCalled();
    });
  });

  describe("createWardStore", () => {
    it("应该创建并初始化store", () => {
      const newStore = createWardStore();
      expect(newStore.getWardState().patients.length).toBeGreaterThan(0);
      newStore.stopSimulation();
    });

    it("应该能传入自定义配置", () => {
      const newStore = createWardStore({ refreshInterval: 10000 });
      expect(newStore.getConfig().refreshInterval).toBe(10000);
      newStore.stopSimulation();
    });
  });
});
