import type { Widgets } from "blessed";
import type { WardStore } from "../data/store";

/** 刷新状态 */
export type RefreshStatus = "running" | "paused" | "stopped";

/**
 * 自动刷新控制器
 *
 * 管理模拟数据循环的生命周期，支持暂停/恢复。
 * 不直接管理定时器——代理到 WardStore.startSimulation() / stopSimulation()，
 * 并确保每次状态切换后刷新屏幕。
 */
export class AutoRefresh {
  private store: WardStore;
  private screen: Widgets.Screen;
  private _status: RefreshStatus = "stopped";

  constructor(store: WardStore, screen: Widgets.Screen) {
    this.store = store;
    this.screen = screen;
  }

  /** 当前刷新状态 */
  get status(): RefreshStatus {
    return this._status;
  }

  /** 启动自动刷新 */
  start(): void {
    if (this._status === "running") return;
    this._status = "running";
    this.store.startSimulation();
    this.screen.render();
  }

  /** 暂停自动刷新（保持当前数据不变，屏幕冻结） */
  pause(): boolean {
    if (this._status !== "running") return false;
    this._status = "paused";
    this.store.stopSimulation();
    this.screen.render();
    return true;
  }

  /** 恢复自动刷新 */
  resume(): boolean {
    if (this._status !== "paused") return false;
    this._status = "running";
    this.store.startSimulation();
    this.screen.render();
    return true;
  }

  /** 暂停/恢复切换 */
  toggle(): void {
    if (this._status === "running") {
      this.pause();
    } else if (this._status === "paused") {
      this.resume();
    }
  }

  /** 停止自动刷新 */
  stop(): void {
    this.store.stopSimulation();
    this._status = "stopped";
    this.screen.render();
  }
}
