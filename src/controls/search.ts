import type { Patient } from "../types";

/** 搜索模式状态变更回调 */
export type SearchCallback = (query: string, isActive: boolean) => void;

/**
 * 搜索控制器——管理搜索模式状态与查询匹配逻辑
 *
 * 职责：
 * - 管理搜索模式的激活/取消
 * - 维护查询字符串（逐字符输入/退格删除）
 * - 按患者姓名或床号进行匹配过滤
 * - 提供 Enter 跳转所需的第一个匹配项
 */
export class SearchController {
  private _active = false;
  private _query = "";
  private _onChange: SearchCallback | null = null;

  /** 搜索模式是否激活 */
  get isActive(): boolean {
    return this._active;
  }

  /** 当前搜索查询字符串 */
  get query(): string {
    return this._query;
  }

  /** 查询是否非空 */
  get hasQuery(): boolean {
    return this._query.length > 0;
  }

  /** 激活搜索模式，清空上次查询 */
  activate(): void {
    this._active = true;
    this._query = "";
    this._onChange?.("", true);
  }

  /** 停用搜索模式，清空查询 */
  deactivate(): void {
    this._active = false;
    this._query = "";
    this._onChange?.("", false);
  }

  /** 追加一个字符到查询末尾 */
  addChar(ch: string): void {
    if (!this._active) return;
    this._query += ch;
    this._onChange?.(this._query, true);
  }

  /** 删除查询末尾的一个字符 */
  deleteChar(): void {
    if (!this._active || this._query.length === 0) return;
    this._query = this._query.slice(0, -1);
    this._onChange?.(this._query, true);
  }

  /**
   * 按当前查询过滤患者列表
   * 匹配患者姓名（部分匹配，不区分大小写）或床号
   * 无查询时返回全部患者（搜索模式仍激活，但显示全部）
   */
  search(patients: Patient[]): Patient[] {
    if (!this._active || !this._query) return patients;
    const q = this._query.toLowerCase();
    return patients.filter(
      (p) => p.name.toLowerCase().includes(q) || p.bedId.toLowerCase().includes(q),
    );
  }

  /**
   * 获取第一个匹配的患者 ID
   * 用于 Enter 跳转时自动选中并打开详情
   */
  getFirstMatchId(patients: Patient[]): string | null {
    if (!this._active || !this._query) return null;
    const results = this.search(patients);
    return results.length > 0 ? results[0].id : null;
  }

  /**
   * 检查指定患者是否匹配当前搜索
   * 用于床位网格中高亮匹配项
   */
  matchesPatient(patient: Patient): boolean {
    if (!this._active || !this._query) return true;
    const q = this._query.toLowerCase();
    return patient.name.toLowerCase().includes(q) || patient.bedId.toLowerCase().includes(q);
  }

  /** 注册搜索状态/查询变更回调 */
  set onChange(cb: SearchCallback | null) {
    this._onChange = cb;
  }
}
