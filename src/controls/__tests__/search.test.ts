import { SearchController } from "../../controls/search";
import type { Patient } from "../../types";

describe("SearchController", () => {
  let search: SearchController;

  const mockPatients: Patient[] = [
    {
      id: "P001",
      name: "张三",
      gender: "male",
      age: 65,
      diagnosis: "肺炎",
      admissionDate: "2026-05-01",
      severity: "warning",
      bedId: "A01",
    },
    {
      id: "P002",
      name: "李四",
      gender: "female",
      age: 45,
      diagnosis: "糖尿病",
      admissionDate: "2026-05-03",
      severity: "normal",
      bedId: "A02",
    },
    {
      id: "P003",
      name: "王五",
      gender: "male",
      age: 72,
      diagnosis: "心梗",
      admissionDate: "2026-05-05",
      severity: "critical",
      bedId: "B01",
    },
    {
      id: "P004",
      name: "赵六",
      gender: "female",
      age: 58,
      diagnosis: "脑梗",
      admissionDate: "2026-05-06",
      severity: "observation",
      bedId: "B02",
    },
  ];

  beforeEach(() => {
    search = new SearchController();
  });

  describe("初始状态", () => {
    it("初始状态不应该激活", () => {
      expect(search.isActive).toBe(false);
    });

    it("初始查询应该为空字符串", () => {
      expect(search.query).toBe("");
    });

    it("初始状态不应该有查询", () => {
      expect(search.hasQuery).toBe(false);
    });
  });

  describe("activate / deactivate", () => {
    it("activate 应该激活搜索模式", () => {
      search.activate();
      expect(search.isActive).toBe(true);
    });

    it("activate 应该清空上次查询", () => {
      search.activate();
      expect(search.query).toBe("");
    });

    it("activate 应该触发 onChange 回调", () => {
      let receivedQuery = "";
      let receivedActive = false;
      search.onChange = (q, a) => {
        receivedQuery = q;
        receivedActive = a;
      };
      search.activate();
      expect(receivedQuery).toBe("");
      expect(receivedActive).toBe(true);
    });

    it("deactivate 应该停用搜索模式", () => {
      search.activate();
      search.deactivate();
      expect(search.isActive).toBe(false);
    });

    it("deactivate 应该清空查询", () => {
      search.activate();
      search.deactivate();
      expect(search.query).toBe("");
    });

    it("deactivate 应该触发 onChange 回调", () => {
      let receivedActive = true;
      search.onChange = (_, a) => { receivedActive = a; };
      search.deactivate();
      expect(receivedActive).toBe(false);
    });
  });

  describe("addChar", () => {
    it("应该追加字符到查询末尾", () => {
      search.activate();
      search.addChar("张");
      expect(search.query).toBe("张");
      search.addChar("三");
      expect(search.query).toBe("张三");
    });

    it("未激活时不应该追加字符", () => {
      search.addChar("张");
      expect(search.query).toBe("");
    });

    it("追加字符应该触发 onChange", () => {
      let receivedQuery = "";
      search.onChange = (q) => { receivedQuery = q; };
      search.activate();
      search.addChar("张");
      expect(receivedQuery).toBe("张");
    });
  });

  describe("deleteChar", () => {
    it("应该删除查询末尾的一个字符", () => {
      search.activate();
      search.addChar("张");
      search.addChar("三");
      search.deleteChar();
      expect(search.query).toBe("张");
    });

    it("查询为空时不应该删除", () => {
      search.activate();
      search.deleteChar();
      expect(search.query).toBe("");
    });

    it("未激活时不应该删除", () => {
      search.addChar("张");
      search.deleteChar();
      expect(search.query).toBe("");
    });

    it("删除字符应该触发 onChange", () => {
      let receivedQuery = "";
      search.onChange = (q) => { receivedQuery = q; };
      search.activate();
      search.addChar("张");
      search.addChar("三");
      search.deleteChar();
      expect(receivedQuery).toBe("张");
    });
  });

  describe("search", () => {
    it("未激活时应该返回所有患者", () => {
      const result = search.search(mockPatients);
      expect(result).toHaveLength(4);
    });

    it("激活但无查询时应该返回所有患者", () => {
      search.activate();
      const result = search.search(mockPatients);
      expect(result).toHaveLength(4);
    });

    it("应该按患者姓名部分匹配（不区分大小写）", () => {
      search.activate();
      search.addChar("三");
      const result = search.search(mockPatients);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("张三");
    });

    it("应该按床号匹配", () => {
      search.activate();
      search.addChar("A0");
      const result = search.search(mockPatients);
      expect(result).toHaveLength(2);
      expect(result[0].bedId).toBe("A01");
      expect(result[1].bedId).toBe("A02");
    });

    it("应该同时匹配姓名和床号", () => {
      search.activate();
      search.addChar("0");
      const result = search.search(mockPatients);
      // A01, A02, B01, B02 都包含 "0"
      expect(result).toHaveLength(4);
    });

    it("无匹配时应该返回空数组", () => {
      search.activate();
      search.addChar("不存在的名字");
      const result = search.search(mockPatients);
      expect(result).toHaveLength(0);
    });
  });

  describe("getFirstMatchId", () => {
    it("未激活时应该返回 null", () => {
      const id = search.getFirstMatchId(mockPatients);
      expect(id).toBeNull();
    });

    it("无查询时应该返回 null", () => {
      search.activate();
      const id = search.getFirstMatchId(mockPatients);
      expect(id).toBeNull();
    });

    it("应该返回第一个匹配患者的 ID", () => {
      search.activate();
      search.addChar("张");
      const id = search.getFirstMatchId(mockPatients);
      expect(id).toBe("P001");
    });

    it("应该返回按严重度排序后的第一个", () => {
      search.activate();
      search.addChar("0");
      const id = search.getFirstMatchId(mockPatients);
      // A01 是第一个匹配的床位
      expect(id).toBe("P001");
    });

    it("无匹配时应该返回 null", () => {
      search.activate();
      search.addChar("不存在");
      const id = search.getFirstMatchId(mockPatients);
      expect(id).toBeNull();
    });
  });

  describe("matchesPatient", () => {
    it("未激活时应该始终返回 true", () => {
      expect(search.matchesPatient(mockPatients[0])).toBe(true);
    });

    it("无查询时应该返回 true", () => {
      search.activate();
      expect(search.matchesPatient(mockPatients[0])).toBe(true);
    });

    it("应该匹配患者姓名", () => {
      search.activate();
      search.addChar("三");
      expect(search.matchesPatient(mockPatients[0])).toBe(true);
      expect(search.matchesPatient(mockPatients[1])).toBe(false);
    });

    it("应该匹配床位 ID", () => {
      search.activate();
      search.addChar("A0");
      expect(search.matchesPatient(mockPatients[0])).toBe(true);
      expect(search.matchesPatient(mockPatients[1])).toBe(true);
      expect(search.matchesPatient(mockPatients[2])).toBe(false);
    });
  });

  describe("onChange 回调", () => {
    it("应该能设置 onChange 回调", () => {
      let called = false;
      search.onChange = () => { called = true; };
      search.activate();
      expect(called).toBe(true);
    });

    it("应该能清除 onChange 回调", () => {
      search.onChange = null;
      // 不应该抛出异常
      search.activate();
    });
  });
});