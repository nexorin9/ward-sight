# WardSight — Ward Status ASCII Terminal

## Overview

WardSight is an ASCII terminal tool for night-shift medical staff to monitor ward status. It collects patient bed assignments, vital signs, and alerts from HIS/nursing systems, displaying all key metrics in a high-density ASCII/low-pixel layout on a single screen. It helps on-call staff quickly grasp ward conditions without switching between multiple systems. Especially suitable for legacy terminals in hospital on-call rooms, low-bandwidth environments, or SSH remote monitoring scenarios.

## Use Cases

- **Night Shift Monitoring**: Duty doctors/nurses can quickly view all ward patient statuses and alerts
- **Legacy Terminals**: Low-spec computers in hospital on-call rooms that cannot run Web dashboards smoothly
- **Low-Bandwidth Environments**: View ward status remotely via SSH without loading heavy Web pages
- **Multi-Ward Monitoring**: Focus on key metrics from multiple wards simultaneously on a single terminal screen

## Installation

```bash
# Clone the repository
git clone https://github.com/your-org/ward-sight.git
cd ward-sight

# Install dependencies
npm install

# Build
npm run build

# Start
npm start
```

## Usage

### Basic Launch

```bash
npm start
```

Starts with mock data by default, generating simulated ward data for 36 beds (configurable).

### Command-Line Arguments

| Argument | Description |
|----------|-------------|
| `--config <path>` | Specify configuration file path |
| `--data <path>` | Import data from JSON file |
| `--export` | Export current data snapshot as JSON |
| `--beds <number>` | Set number of beds |
| `--interval <seconds>` | Set refresh interval (seconds) |

## Keyboard Shortcuts

| Key | Function |
|-----|----------|
| `↑ ↓ ← →` | Navigate and move focus |
| `Tab` | Cycle through area focus |
| `Enter` | Select patient, open detail view |
| `Esc` | Return to previous view |
| `q` | Quit program |
| `r` | Manually refresh data |
| `Space` | Pause/Resume auto-refresh |
| `n` | Toggle day/night mode |
| `/` | Enter search mode |
| `F1-F4` | Filter by severity level (All/Critical/Warning/Observe) |

## View Description

### Overview View (Default)

Four-area layout:
- **Top**: Ward summary (total beds, occupancy rate, critical patients, admissions/discharges)
- **Center Main Area**:
  - Bed status grid (colored blocks showing occupancy and severity for each bed)
  - Patient list (key patient info sorted by severity)
  - Vital signs dashboard (HR, BP, SpO2, temperature, etc. for selected patient)
  - Alert panel (real-time alert event list)
- **Bottom**: Status bar (keyboard shortcut hints, current mode, refresh time)

### Detail View

After selecting a patient:
- Complete patient information
- All latest vital signs with trend changes
- Associated alert history

## Configuration

WardSight supports JSON configuration files, reading from the following paths (by priority, highest first):

1. `./wardsight.config.json` (current directory)
2. `~/.wardsight/config.json` (user directory)

Configuration example:

```json
{
  "refreshInterval": 5,
  "colorTheme": "dark",
  "layout": "default",
  "dataSource": "mock",
  "beds": {
    "total": 36,
    "areas": ["ICU-A", "ICU-B", "Observation"]
  }
}
```

## Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Terminal UI**: blessed + blessed-contrib
- **Data Sources**: Mock simulator / JSON file import

## ASCII Terminal Layout Preview

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  WardSight Ward Status Dashboard    Beds: 36  Occupied: 32  Empty: 4   Critical: 3  Admit: 2  Discharge: 1  │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   Bed Grid (ICU-A / ICU-B / Observation)                                    │
│                                                                              │
│   [01][02][03][04][05][06]  ...  [33][34][35][36]                           │
│     █      █      █      █      ▓      ░                                      │
│                                                                              │
│   ┌─────────────────────────┐  ┌─────────────────────────────────────────┐  │
│   │ Patient List (by severity)│  │ Vital Signs Dashboard                  │  │
│   │ ▸ 08 Wang Lei   MI    ●  │  │ HR       BP      SpO2    Temp   RR     │  │
│   │   12 Li Na     PNA   ▲  │  │  ♥ 82   128/80  97%    37.2   18     │  │
│   │   15 Zhang Wei  FX    ▲  │  │                                       │  │
│   │   03 Zhao Min   DM    ●  │  │                                       │  │
│   └─────────────────────────┘  └─────────────────────────────────────────┘  │
│                                                                              │
│   ┌───────────────────────────────────────────────────────────────────────┐  │
│   │ ⚠ Alert Panel                                     Unconfirmed: 5              │  │
│   │ [14:32:08] Bed 08 Wang Lei - Arrhythmia (HR 152 bpm)        ● Critical          │  │
│   │ [14:30:45] Bed 12 Li Na - Hypoxemia (SpO2 88%)               ● Critical          │  │
│   │ [14:28:12] Bed 03 Zhao Min - Blood Glucose HI               ▲ Warning          │  │
│   └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
├──────────────────────────────────────────────────────────────────────────────┤
│  ↑↓=Navigate  Tab=Switch Area  Enter=Detail  Esc=Back  q=Quit  r=Refresh  Space=Pause  n=Night Mode  /│
└───────────────────────────────────────────────────────────────────────────────[14:32:15]─┘
```

> **Legend**: `█`=Normal  `▓`=Observe  `▒`=Warning  `░`=Empty  `●`=Critical  `▲`=Warning  `△`=Observe

## Project Structure

```
ward-sight/
├── src/
│   ├── index.ts              # Program entry point
│   ├── types.ts              # Data type definitions
│   ├── config.ts             # Configuration loading
│   ├── data/                 # Data layer
│   │   ├── store.ts          # State management and event push
│   │   ├── mockPatients.ts   # Simulated patient data
│   │   ├── mockVitals.ts     # Simulated vital signs
│   │   ├── mockAlerts.ts     # Simulated alerts
│   │   └── exporter.ts       # Data export
│   ├── ui/                   # UI layer
│   │   ├── screen.ts         # Blessed main screen
│   │   ├── header.ts         # Ward summary header
│   │   ├── bedGrid.ts        # Bed status grid
│   │   ├── patientList.ts    # Patient list
│   │   ├── vitalsDash.ts     # Vital signs dashboard
│   │   ├── alertsPanel.ts    # Alert panel
│   │   ├── detailView.ts     # Patient detail view
│   │   ├── statusBar.ts      # Bottom status bar
│   │   └── colors.ts         # Color system
│   └── controls/             # Control layer
│       ├── keyboard.ts       # Keyboard input handling
│       ├── refresh.ts        # Auto refresh
│       ├── filter.ts         # Severity filtering
│       └── search.ts         # Patient search
├── data/                     # Sample data directory
│   └── sample-ward.json      # Sample data file
├── package.json
├── tsconfig.json
├── .gitignore
├── README.md
└── buymeacoffee.png
```

## License

MIT
