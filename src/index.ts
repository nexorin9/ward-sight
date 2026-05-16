import * as blessed from "blessed";
import type { Widgets } from "blessed";
import { createWardStore } from "./data/store";
import { createScreen, createLayout, render, destroyScreen } from "./ui/screen";
import { WardHeader } from "./ui/header";
import { BedGrid } from "./ui/bedGrid";
import { PatientList } from "./ui/patientList";
import { VitalsDash } from "./ui/vitalsDash";
import { AlertsPanel } from "./ui/alertsPanel";
import { DetailView } from "./ui/detailView";
import { getColorTheme, setColorTheme, DAY_THEME, NIGHT_THEME } from "./ui/colors";
import { loadConfig, saveTheme } from "./config";
import { applyTheme } from "./ui/screen";
import { KeyboardController, FOCUS_AREAS, FOCUS_AREA_LABELS } from "./controls/keyboard";
import type { FocusArea } from "./controls/keyboard";
import { AutoRefresh } from "./controls/refresh";
import type { RefreshStatus } from "./controls/refresh";
import { StatusBar } from "./ui/statusBar";
import { FilterController } from "./controls/filter";
import { SearchController } from "./controls/search";
import { saveExportToFile, generateSampleWardData } from "./data/exporter";

// ==================== 命令行参数解析 ====================

const args = process.argv.slice(2);
const exportMode = args.includes("--export") || args.includes("-e");

// ==================== 初始化 ====================

const store = createWardStore();

// ==================== 导出模式 ====================

if (exportMode) {
  // 导出模式：生成示例数据并保存到 data/sample-ward.json
  const data = generateSampleWardData();
  const filePath = "./data/sample-ward.json";
  const fs = require("fs");

  // 确保 data 目录存在
  const dir = filePath.substring(0, filePath.lastIndexOf("/"));
  if (dir) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(filePath, data, "utf-8");
  console.log(`示例数据已导出到: ${filePath}`);
  process.exit(0);
}

const screen = createScreen();
const layout = createLayout();

// 加载已保存配置（主题模式等）
const savedConfig = loadConfig();
if (savedConfig.colorTheme === "night") {
  setColorTheme(NIGHT_THEME);
  applyTheme(NIGHT_THEME);
}

// 严重度筛选控制器
const filterController = new FilterController();

// 搜索控制器
const searchController = new SearchController();

// 头部摘要组件
const wardHeader = new WardHeader(store, layout.header, filterController);

// ==================== 主体布局（四区域，带边框） ====================

/** 统一边框样式：未聚焦时使用深灰，聚焦时动态高亮 */
function dimBorder(): { fg: string } {
  return { fg: "#444" };
}

// 床位网格（上 50%）
const gridBox = blessed.box({
  parent: layout.body,
  top: 0,
  left: 0,
  width: "100%",
  height: "50%",
  tags: true,
  style: { fg: "white", bg: "black", border: dimBorder() },
  border: { type: "line" },
  scrollable: true,
  alwaysScroll: true,
  scrollbar: { ch: " ", style: { inverse: true } },
});

// 左下：患者列表（占底部左 40%，上 50% 中的上 25%）
const listBox = blessed.box({
  parent: layout.body,
  top: "50%",
  left: 0,
  width: "40%",
  height: "25%",
  tags: true,
  style: { fg: "white", bg: "black", border: dimBorder() },
  border: { type: "line" },
  scrollable: true,
  alwaysScroll: true,
  scrollbar: { ch: " ", style: { inverse: true } },
});

// 右下上：体征仪表盘（占底部右 60%，上 50% 中的上 25%）
const vitalsBox = blessed.box({
  parent: layout.body,
  top: "50%",
  left: "40%",
  width: "60%",
  height: "25%",
  tags: true,
  style: { fg: "white", bg: "black", border: dimBorder() },
  border: { type: "line" },
  scrollable: true,
  alwaysScroll: true,
  scrollbar: { ch: " ", style: { inverse: true } },
});

// 底行：告警面板（占全宽 25%）
const alertsBox = blessed.box({
  parent: layout.body,
  top: "75%",
  left: 0,
  width: "100%",
  height: "25%",
  tags: true,
  style: { fg: "white", bg: "black", border: dimBorder() },
  border: { type: "line" },
  scrollable: true,
  alwaysScroll: true,
  scrollbar: { ch: " ", style: { inverse: true } },
});

// 床位网格组件
const bedGrid = new BedGrid(store, gridBox, filterController, searchController);

// 患者列表面板
const patientList = new PatientList(store, listBox, filterController, searchController);

// 体征仪表盘组件
const vitalsDash = new VitalsDash(store, vitalsBox);

// 告警面板组件
const alertsPanel = new AlertsPanel(store, alertsBox);

// 患者详情视图覆盖面板
const detailView = new DetailView(store, screen, layout.body);

// ==================== 焦点边框更新 ====================

/** 按键盘控制器的当前状态更新所有区域边框颜色 */
function updateFocusBorders(): void {
  const boxes: Record<FocusArea, Widgets.BoxElement> = {
    grid: gridBox,
    list: listBox,
    vitals: vitalsBox,
    alerts: alertsBox,
  };

  const showFocus = keyboard.currentView === "overview";
  const focusColor = getColorTheme().focusBorder;

  for (const area of FOCUS_AREAS) {
    const box = boxes[area];
    if (showFocus && area === keyboard.currentFocus) {
      box.style.border = { fg: focusColor };
    } else {
      box.style.border = { fg: "#444" };
    }
  }
  render();
}

// ==================== 状态栏刷新 ====================

const statusBar = new StatusBar(
  layout.footer,
  store,
  filterController,
  searchController,
  () => keyboard.currentView,
  () => keyboard.currentFocus,
  () => autoRefresh.status as RefreshStatus,
);

function updateStatusBar(): void {
  statusBar.refresh();
  render();
}

// ==================== 键盘控制 ====================

// 创建键盘控制器并注入所有依赖
const keyboard = new KeyboardController(
  store,
  screen,
  bedGrid,
  patientList,
  detailView,
  vitalsBox,
  alertsBox,
  layout,
  filterController,
  searchController,
);

keyboard.onUpdateFocusBorders = updateFocusBorders;
keyboard.onUpdateStatusBar = updateStatusBar;

// 搜索模式 Enter 选中匹配患者 → 打开详情
keyboard.onSearchSelect = (patientId: string) => {
  patientList.selectPatient(patientId);
  detailView.show(patientId);
  updateFocusBorders();
  updateStatusBar();
};

// 搜索状态变更 → 刷新患者列表和床位网格（+ 缓存失效）
searchController.onChange = (_query: string, _active: boolean) => {
  patientList.invalidateCache();
  patientList.refresh();
  bedGrid.refresh();
  updateStatusBar();
  render();
};

keyboard.setup();

// 主题切换回调 → 更新屏幕背景色 + 持久化 + 全组件重绘
keyboard.onThemeToggle = () => {
  const theme = getColorTheme();
  applyTheme(theme);
  saveTheme(store.getConfig().colorTheme as "day" | "night");
  wardHeader.refresh();
  bedGrid.refresh();
  patientList.refresh();
  vitalsDash.refresh();
  alertsPanel.refresh();
  render();
};

// ==================== 自动刷新控制 ====================

const autoRefresh = new AutoRefresh(store, screen);
keyboard.onRefreshToggle = () => autoRefresh.toggle();

// ==================== 筛选控制 ====================

// 过滤状态变更时触发布局重绘（+ 缓存失效）
filterController.onChange = () => {
  wardHeader.refresh();
  bedGrid.refresh();
  patientList.invalidateCache();
  patientList.refresh();
  vitalsDash.refresh();
  alertsPanel.refresh();
  updateStatusBar();
  render();
};

// ==================== 事件绑定 ====================

// 所有 store 事件合并为单个批量 UI 刷新，避免多次 render()
// renderFramePending 防止高频刷新导致终端卡顿（throttle 至 100ms）
let renderFramePending = false;
let renderFrameTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRenderFrame(): void {
  if (renderFramePending) return;
  renderFramePending = true;
  if (renderFrameTimer) clearTimeout(renderFrameTimer);
  renderFrameTimer = setTimeout(() => {
    wardHeader.refresh();
    bedGrid.refresh();
    patientList.refresh();
    vitalsDash.refresh();
    alertsPanel.refresh();
    updateFocusBorders();
    updateStatusBar();
    render();
    renderFramePending = false;
  }, 100); // throttle: 每秒最多 10 次全量重绘
}

store.on("update", () => {
  scheduleRenderFrame();
});

store.on("alert", () => {
  scheduleRenderFrame();
});

store.on("vitalsUpdate", () => {
  scheduleRenderFrame();
});

// ==================== 启动 ====================

wardHeader.refresh();
bedGrid.refresh();
patientList.refresh();
vitalsDash.refresh();
alertsPanel.refresh();
updateFocusBorders();
updateStatusBar();

// 启动模拟数据循环
autoRefresh.start();

// ==================== 优雅关闭 ====================

function cleanup(): void {
  console.log("\n正在关闭 WardSight...");
  autoRefresh.stop();
  store.reset();
  destroyScreen();
  console.log("已恢复终端状态，感谢使用 WardSight！");
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);

// 捕获未处理异常
process.on("uncaughtException", (err: Error) => {
  console.error("\n[错误] 未捕获的异常:", err.message);
  console.error(err.stack);
  cleanup();
});

// 捕获未处理的 Promise 拒绝
process.on("unhandledRejection", (reason: unknown) => {
  console.error("\n[错误] 未处理的 Promise 拒绝:", reason);
  cleanup();
});
