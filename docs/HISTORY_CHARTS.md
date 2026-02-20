# Příklady použití HistoryChart

## Základní použití

### 1. Import komponenty
```tsx
import { HistoryChart } from './components/HistoryChart';
```

### 2. Přidání do SystemCard nebo Monitor

**Ukázka v Monitor.tsx:**
```tsx
<div className="systems-container">
  {data && data?.map((entry, index) => (
    <div key={index}>
      <SystemCard
        hostname={entry.hostname}
        osCaption={entry.osCaption}
        timestamp={entry.timestamp}
        data={entry.data}
        loading={loadings?.[index]}
        error={errors?.[index]}
      />
      
      {/* Grafy pro konkrétní metriky */}
      <div className="charts-grid">
        <HistoryChart 
          clientIndex={index}
          metricPath="data.cpuUsage"
          title="CPU Usage (%)"
          maxPoints={60}
          height={120}
        />
        
        <HistoryChart 
          clientIndex={index}
          metricPath="data.ramUsage"
          title="RAM Usage (MB)"
          maxPoints={60}
          height={120}
        />
      </div>
    </div>
  ))}
</div>
```

## Pokročilé použití

### Samostatná stránka s grafy

```tsx
import { HistoryChart } from '../components/HistoryChart';
import './ChartsPage.css';

const ChartsPage = () => {
  return (
    <div className="charts-page">
      <h1>Performance History</h1>
      
      <div className="charts-grid">
        <HistoryChart 
          clientIndex={0}
          metricPath="data.cpuUsage"
          title="CPU Usage"
          maxPoints={120}
        />
        
        <HistoryChart 
          clientIndex={0}
          metricPath="data.cpuTemp"
          title="CPU Temperature"
          maxPoints={120}
        />
        
        <HistoryChart 
          clientIndex={0}
          metricPath="data.ramUsagePercent"
          title="RAM Usage %"
          maxPoints={120}
        />
        
        <HistoryChart 
          clientIndex={0}
          metricPath="data.gpuUsage"
          title="GPU Usage"
          maxPoints={120}
        />
      </div>
    </div>
  );
};
```

### CSS pro grid layout

```css
/* ChartsPage.css */
.charts-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

@media (max-width: 768px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
```

## Vlastní grafová komponenta s knihovnou

Pro produkční použití doporučuji použít profesionální grafovou knihovnu:

### Příklad s Recharts

```bash
npm install recharts
```

```tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useHistory } from '../context/useHistory';
import { useEffect, useState } from 'react';

const RechartsExample = ({ clientIndex }: { clientIndex: number }) => {
  const { getHistory } = useHistory();
  const [data, setData] = useState([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const history = getHistory(clientIndex, 60);
      const formatted = history.map(point => ({
        time: new Date(point.timestamp).toLocaleTimeString(),
        cpu: point.data.data.cpuUsage,
        ram: point.data.data.ramUsagePercent
      }));
      setData(formatted);
    }, 1000);

    return () => clearInterval(interval);
  }, [clientIndex]);

  return (
    <LineChart width={600} height={300} data={data}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="time" />
      <YAxis />
      <Tooltip />
      <Line type="monotone" dataKey="cpu" stroke="#8884d8" name="CPU %" />
      <Line type="monotone" dataKey="ram" stroke="#82ca9d" name="RAM %" />
    </LineChart>
  );
};
```

## Tips

1. **Performance**: HistoryChart se automaticky updatuje každou sekundu
2. **Responsive**: SVG se přizpůsobuje šířce kontejneru
3. **Custom metriky**: `metricPath` podporuje vnořené objekty (např. "data.cpu.usage")
4. **Dark mode**: Komponenta podporuje CSS variables pro theming

## Další možnosti

- **Chart.js**: https://www.chartjs.org/
- **Visx**: https://airbnb.io/visx/
- **Apache ECharts**: https://echarts.apache.org/
- **Plot**: https://observablehq.com/plot/
