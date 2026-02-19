# Design Template for PC Monitoring Dashboard

## 🎨 Overall Concept

Modern monitoring dashboard with emphasis on **clarity**, **visualization** and **real-time data**. Design is based on Material Design principles with custom modifications.

## 📐 Layout Structure

### 1. Header
```
┌─────────────────────────────────────────────────────────────┐
│  🖥️ PC Monitor Dashboard        [Refresh: 2s ▼] [🌙] [🌐]   │
└─────────────────────────────────────────────────────────────┘
```
- Logo/icon on the left
- Application name
- Controls on the right (refresh interval, theme, language)
- Light/Dark mode ready

### 2. System Cards
Separate card for each monitored PC with expanded content:

```
┌─────────────────────────────────────────────────────────────┐
│ 💻 DESKTOP-PC-01                          🟢 Online          │
│ Windows 11 Pro | Last update: 2s ago                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐  │
│  │   💾 CPU       │ │   🧠 RAM       │ │   🎮 GPU       │  │
│  │   ┌────┐       │ │   ┌────┐       │ │   ┌────┐       │  │
│  │   │ 45%│       │ │   │ 62%│       │ │   │ 78%│       │  │
│  │   └────┘       │ │   └────┘       │ │   └────┘       │  │
│  │  Intel i7      │ │  16/32 GB      │ │  RTX 3080      │  │
│  │  3.6 GHz       │ │  Used          │ │  82°C          │  │
│  └────────────────┘ └────────────────┘ └────────────────┘  │
│                                                               │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────────┐  │
│  │   💿 Disk C:   │ │   📶 Network   │ │   ⚡ Uptime    │  │
│  │   [████████░░] │ │   ⬇ 125 Mb/s  │ │   5d 3h 24m    │  │
│  │   450/500 GB   │ │   ⬆ 45 Mb/s   │ │                │  │
│  │   90% used     │ │                │ │   Processes:   │  │
│  └────────────────┘ └────────────────┘ │   124 running  │  │
│                                         └────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## 🎨 Visual Elements

### Circular Progress
For CPU, RAM, GPU usage:
- **0-60%** = green (`#4caf50`)
- **61-85%** = orange (`#ff9800`)
- **86-100%** = red (`#f44336`)

### Linear Progress Bar
For disks:
- Bar with gradient based on usage
- Tooltip with precise numbers on hover

### Status Badges
- 🟢 **Online** - system is responding
- 🟡 **Warning** - high resource usage
- 🔴 **Offline** - not responding
- ⚪ **Loading** - loading data

### Data Cards
```css
.metric-card {
  background: var(--card-bg);
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  transition: transform 0.2s, box-shadow 0.2s;
}

.metric-card:hover {
  /* transform: translateY(-4px); */
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
}
```

## 🎨 Color Palette

### Light Mode
```css
--primary: #2196F3;
--primary-dark: #1976D2;
--success: #4caf50;
--warning: #ff9800;
--error: #f44336;
--background: #f5f7fa;
--surface: #ffffff;
--text-primary: #212121;
--text-secondary: #757575;
--text-disabled: #c0c0c0;
```

### Dark Mode
```css
--primary: #64B5F6;
--primary-dark: #42A5F5;
--success: #81C784;
--warning: #FFB74D;
--error: #E57373;
--background: #121212;
--surface: #1e1e1e;
--text-primary: #ffffff;
--text-secondary: #b0b0b0;
--text-disabled: ...
```

## 📊 Components for Implementation

### 1. MetricCard Component
```tsx
interface MetricCardProps {
  title: string;
  value: number;
  unit: string;
  icon: string;
  type: 'circular' | 'linear';
  details?: string[];
}
```

### 2. CircularProgress Component
```tsx
interface CircularProgressProps {
  value: number;      // 0-100
  size: number;       // velikost v px
  strokeWidth: number;
  showLabel: boolean;
}
```

### 3. SystemCard Component
```tsx
interface SystemCardProps {
  hostname: string;
  osCaption: string;
  status: 'online' | 'offline' | 'warning';
  timestamp: string;
  data: TMonitorData;
}
```

### 4. StatusBadge Component
```tsx
interface StatusBadgeProps {
  status: 'online' | 'offline' | 'warning' | 'loading';
  label: string;
}
```

## 📱 Responsive Design

### Desktop (> 1200px)
- 3 metric cards side by side
- Full width for system cards

### Tablet (768px - 1200px)
- 2 metric cards side by side
- Adjusted paddings

### Mobile (< 768px)
- 1 metric per row
- Stack layout
- Larger touch targets

```css
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  padding: 20px;
}

@media (max-width: 768px) {
  .metrics-grid {
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 12px;
  }
}
```

## 🎭 Animations and Transitions

### Loading States
```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.loading {
  animation: pulse 1.5s ease-in-out infinite;
}
```

### Data Update Animation
- Subtle "flash" on value update
- Fade-in for new data
- Smooth number transitions

```css
@keyframes flash {
  0% { background-color: var(--primary); opacity: 0.3; }
  100% { opacity: 0; }
}

.data-updated {
  animation: flash 0.6s ease-out;
}
```

## 🔤 Typography

### Fonts
- **Primary**: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI'
- **Mono**: 'JetBrains Mono', 'Fira Code', monospace (for numbers)

### Sizes
```css
--text-xs: 0.75rem;   /* 12px - timestamps */
--text-sm: 0.875rem;  /* 14px - labels */
--text-base: 1rem;    /* 16px - base text */
--text-lg: 1.125rem;  /* 18px - headings */
--text-xl: 1.5rem;    /* 24px - large metrics */
--text-2xl: 2rem;     /* 32px - system name */
```

## 📦 Recommended Libraries

### UI Components
- **Recharts** - charts and visualizations
- **react-circular-progressbar** - circular progress bars
- **lucide-react** or **react-icons** - icons
- **framer-motion** - animations

### Installation
```bash
npm install recharts react-circular-progressbar lucide-react framer-motion
```

## 🎯 Implementation Priority

1. **Phase 1** (Foundation)
   - Redesign Monitor component
   - Implement MetricCard
   - Basic grid layout

2. **Phase 2** (Visualization)
   - CircularProgress components
   - Color coding based on values
   - StatusBadge components

3. **Phase 3** (Advanced)
   - History charts (line charts)
   - Update animations
   - Extended hover details

4. **Phase 4** (Polish)
   - Responsive adjustments
   - Performance optimization
   - Accessibility (A11y)

## 🎨 Mockup Examples

### Desktop View
```
┌──────────────────────────────────────────────────────────┐
│                   🖥️ PC Monitor Dashboard                 │
│                                     [⚙ 2s] [🌙] [EN]      │
├──────────────────────────────────────────────────────────┤
│                                                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │ 💻 WORKSTATION-01            🟢 Online • 2s ago   │  │
│  │ Windows 11 Pro                                     │  │
│  ├────────────────────────────────────────────────────┤  │
│  │  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐    │  │
│  │  │ CPU │  │ RAM │  │ GPU │  │Disk │  │ Net │    │  │
│  │  │ 45% │  │ 62% │  │ 78% │  │ 90% │  │ ⬇⬆  │    │  │
│  │  └─────┘  └─────┘  └─────┘  └─────┘  └─────┘    │  │
│  └────────────────────────────────────────────────────┘  │
│                                                            │
│  ┌────────────────────────────────────────────────────┐  │
│  │ 💻 SERVER-02                 🔴 Offline • 15s ago │  │
│  │ Windows Server 2022                                │  │
│  ├────────────────────────────────────────────────────┤  │
│  │  Connection lost. Retrying...                      │  │
│  └────────────────────────────────────────────────────┘  │
│                                                            │
└──────────────────────────────────────────────────────────┘
```

## 🔍 Detailed View on Card Expansion

```
┌──────────────────────────────────────────────────────────┐
│ 💾 CPU Usage                                      45%    │
├──────────────────────────────────────────────────────────┤
│                                                            │
│  Current Usage:    [████████░░░░░░░░░░] 45%             │
│  Model:            Intel Core i7-10700K                   │
│  Frequency:        3.80 GHz                               │
│  Cores:            8 (16 threads)                         │
│  Temperature:      62°C                                   │
│                                                            │
│  [═══════════════════ Last 5 minutes ══════════════════] │
│     %                                                      │
│  100 ┤                                                    │
│   75 ┤        ╭─╮                                         │
│   50 ┤   ╭─╮  │ │  ╭───╮                                 │
│   25 ┤───╯ ╰──╯ ╰──╯   ╰────────                         │
│    0 └─────────────────────────────────────────────────  │
│      12:00  12:01  12:02  12:03  12:04  12:05            │
└──────────────────────────────────────────────────────────┘
```

## 🚀 Future Extension Options

1. **Alerting System**
   - Notifications on threshold exceeded
   - Browser notifications API

2. **Historical Data**
   - Charts for last hour/day/week
   - Export data to CSV

3. **System Comparison**
   - Side-by-side view of multiple PCs
   - Diff view of changes

4. **Custom Dashboards**
   - Drag & drop widgets
   - User layouts
   - Save preferences

5. **Advanced Metrics**
   - Process list (top 10 processes)
   - Event log viewer
   - Service status monitor

---

## 📝 Implementation Notes

- All components should be **TypeScript**
- Use **CSS Variables** for theming
- Implement **lazy loading** for charts
- Cache data in **localStorage** for offline view
- **Accessibility** - keyboard navigation, ARIA labels
- **Performance** - React.memo, useMemo, useCallback where appropriate

---

**Author**: GitHub Copilot  
**Version**: 1.0  
**Date**: February 16, 2026
