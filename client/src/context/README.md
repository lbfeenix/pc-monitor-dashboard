# Context API - Dokumentace

Tato složka obsahuje React Context providery pro správu globálního stavu aplikace.

---

# ConfigContext - Dokumentace

## Přehled

`ConfigContext` poskytuje centralizovanou správu aplikační konfigurace a intervalu aktualizace dat. Načítá konfiguraci z `/config.json` při startu aplikace a umožňuje dynamickou změnu refresh intervalu s perzistencí do localStorage.

## Struktura

```
src/context/
├── ConfigContext.ts        # Definice contextu
├── ConfigContext.tsx       # Provider s logikou (ConfigProvider)
└── useConfig.ts            # Custom hook pro použití
```

## Konfigurace

Provider je zaregistrován v `main.tsx` jako root wrapper:

```tsx
<ConfigProvider>
  <HistoryProvider maxPoints={100}>
    <App />
  </HistoryProvider>
</ConfigProvider>
```

### Konfigurační soubor

`/public/config.json`:
```json
{
  "intervalSecondsDynamic": 2,
  "clients": [
    {
      "host": "localhost",
      "password": "your-password-here",
      "port": 8787
    }
  ]
}
```

## API

### `useConfig()`

Hook pro přístup ke konfiguraci a nastavení:

```typescript
const { 
  data, 
  loading, 
  error, 
  intervalSecondsDynamic, 
  setIntervalSecondsDynamic 
} = useConfig();
```

#### Vlastnosti

##### `data: TConfigData | null`

Načtená konfigurace z `/config.json`.

**Struktura:**
```typescript
type TConfigData = {
  clients: TConfigDataClient[];
  intervalSecondsDynamic?: number;
};

type TConfigDataClient = {
  host: string;
  port: number;
  password: string;
};
```

**Příklad:**
```tsx
const { data } = useConfig();

if (data) {
  console.log(`Počet klientů: ${data.clients.length}`);
  data.clients.forEach(client => {
    console.log(`${client.host}:${client.port}`);
  });
}
```

##### `loading: boolean`

Indikátor, zda se právě načítá konfigurace.

**Příklad:**
```tsx
const { loading } = useConfig();

if (loading) {
  return <LoadingSpinner />;
}
```

##### `error: string | null`

Chybová zpráva, pokud se nepodařilo načíst konfiguraci.

**Příklad:**
```tsx
const { error } = useConfig();

if (error) {
  return <ErrorMessage message={error} />;
}
```

##### `intervalSecondsDynamic: number`

Aktuální interval aktualizace dat v sekundách.

**Výchozí hodnota:** 2 sekundy

**Priorita načtení:**
1. localStorage (`intervalSecondsDynamic`)
2. config.json (`intervalSecondsDynamic`)
3. Výchozí hodnota (2)

**Příklad:**
```tsx
const { intervalSecondsDynamic } = useConfig();

console.log(`Data se aktualizují každých ${intervalSecondsDynamic}s`);
```

##### `setIntervalSecondsDynamic(interval: number): void`

Nastaví nový interval aktualizace a uloží ho do localStorage.

**Parametry:**
- `interval` - Nový interval v sekundách (doporučeno: 1-10)

**Příklad:**
```tsx
const { intervalSecondsDynamic, setIntervalSecondsDynamic } = useConfig();

const handleIntervalChange = (newInterval: number) => {
  setIntervalSecondsDynamic(newInterval);
  console.log(`Interval změněn na ${newInterval}s`);
};

// Použití v UI
<select 
  value={intervalSecondsDynamic} 
  onChange={(e) => handleIntervalChange(Number(e.target.value))}
>
  <option value={1}>1s</option>
  <option value={2}>2s</option>
  <option value={5}>5s</option>
  <option value={10}>10s</option>
</select>
```

## Příklady použití

### Načtení konfigurace

```tsx
import { useConfig } from '../context/useConfig';

const Monitor = () => {
  const { data, loading, error } = useConfig();

  if (loading) {
    return <div>Loading configuration...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <h1>Monitoring {data.clients.length} systems</h1>
      {/* ... */}
    </div>
  );
};
```

### Změna refresh intervalu

```tsx
import { useConfig } from '../context/useConfig';

const RefreshIntervalSelector = () => {
  const { intervalSecondsDynamic, setIntervalSecondsDynamic } = useConfig();

  return (
    <div className="interval-selector">
      <label>Refresh interval:</label>
      <select
        value={intervalSecondsDynamic}
        onChange={(e) => setIntervalSecondsDynamic(Number(e.target.value))}
      >
        {[1, 2, 3, 5, 10].map(interval => (
          <option key={interval} value={interval}>
            {interval}s
          </option>
        ))}
      </select>
    </div>
  );
};
```

### Použití v fetch logice

```tsx
import { useConfig } from '../context/useConfig';
import { useEffect } from 'react';

const DataFetcher = () => {
  const { data: config, intervalSecondsDynamic } = useConfig();

  useEffect(() => {
    if (!config) return;

    const fetchData = async () => {
      // Fetch data from configured clients
      for (const client of config.clients) {
        const response = await fetch(
          `http://${client.host}:${client.port}/status`,
          {
            headers: { 'X-Auth': client.password }
          }
        );
        // Process response...
      }
    };

    fetchData(); // Initial fetch

    const interval = setInterval(fetchData, intervalSecondsDynamic * 1000);
    return () => clearInterval(interval);
  }, [config, intervalSecondsDynamic]);

  return <div>Fetching data...</div>;
};
```

## Vlastnosti a chování

### ✅ Načítání konfigurace
- Automatické načtení při startu aplikace
- Fetch z `/public/config.json`
- Graceful error handling

### ✅ Persistentní interval
- Uložení do localStorage při změně
- Přežije refresh stránky
- Priorita nad hodnotou z config.json

### ✅ Globální sdílení
- Jeden centrální zdroj pravdy
- Dostupné v celé aplikaci přes Context
- Žádné prop drilling

### ✅ Type-safe
- Plná TypeScript podpora
- Validace přes typy
- IntelliSense v IDE

## Error Handling

ConfigProvider gracefully zpracovává chyby:

```tsx
// Pokud config.json selže, používá se localStorage fallback
const savedInterval = localStorage.getItem('intervalSecondsDynamic');
if (savedInterval) {
  setIntervalSecondsDynamic(Number(savedInterval) || 2);
}
```

Komponenta může reagovat na:
```tsx
const { error, loading, data } = useConfig();

if (error) {
  return <ErrorMessage message={error} />;
}

if (loading) {
  return <LoadingSpinner />;
}

if (!data) {
  return <NoConfigMessage />;
}

// Normální rendering s config...
```

## Best Practices

1. **Vždy kontrolujte loading a error stavy**
   ```tsx
   const { data, loading, error } = useConfig();
   if (loading || error || !data) return null;
   ```

2. **Používejte destructuring**
   ```tsx
   const { intervalSecondsDynamic, setIntervalSecondsDynamic } = useConfig();
   ```

3. **Validujte interval před nastavením**
   ```tsx
   const handleChange = (interval: number) => {
     if (interval < 1 || interval > 60) return;
     setIntervalSecondsDynamic(interval);
   };
   ```

4. **Používejte useEffect s dependencies**
   ```tsx
   useEffect(() => {
     // Logika závisející na konfiguraci
   }, [config, intervalSecondsDynamic]);
   ```

---

# HistoryContext - Dokumentace

## Přehled

`HistoryContext` poskytuje centralizovanou správu historických dat monitoringu v paměti. Automaticky udržuje posledních 100 datových bodů pro každého klienta.

## Struktura

```
src/context/
├── HistoryContext.ts       # Definice contextu
├── HistoryProvider.tsx     # Provider s logikou
└── useHistory.ts           # Custom hook pro použití
```

## Konfigurace

Provider je zaregistrován v `main.tsx`:

```tsx
<HistoryProvider maxPoints={100}>
  <App />
</HistoryProvider>
```

Parametr `maxPoints` určuje maximální počet uchovávaných datových bodů na klienta (výchozí: 100).

## API

### `useHistory()`

Hook pro přístup k historickým datům:

```typescript
const { addDataPoint, getHistory, clearHistory, clearAllHistory } = useHistory();
```

#### `addDataPoint(clientIndex: number, data: TMonitorData)`

Přidá nový datový bod do historie klienta. Automaticky odstraní nejstarší bod, pokud je dosaženo limitu.

**Použití v Monitor.tsx:**
```tsx
const { addDataPoint } = useHistory();

// Po získání dat ze serveru
addDataPoint(index, result);
```

#### `getHistory(clientIndex: number, maxPoints?: number): THistoryDataPoint[]`

Vrátí historii pro konkrétního klienta.

**Parametry:**
- `clientIndex` - Index klienta (0-N)
- `maxPoints` - Volitelné omezení počtu vrácených bodů (vrací posledních N)

**Příklad:**
```tsx
const { getHistory } = useHistory();

// Získat celou historii
const allHistory = getHistory(0);

// Získat posledních 50 bodů
const recentHistory = getHistory(0, 50);
```

#### `clearHistory(clientIndex: number)`

Vymaže historii konkrétního klienta.

**Příklad:**
```tsx
const { clearHistory } = useHistory();

// Vymazat historii prvního klienta
clearHistory(0);
```

#### `clearAllHistory()`

Vymaže historii všech klientů.

**Příklad:**
```tsx
const { clearAllHistory } = useHistory();

// Vymazat vše
clearAllHistory();
```

## Datová struktura

### THistoryDataPoint

```typescript
type THistoryDataPoint = {
  timestamp: number;        // Unix timestamp v milisekundách
  data: TMonitorData;       // Kompletní monitoring data
};
```

### Ukázka dat

```typescript
{
  timestamp: 1708459323456,
  data: {
    hostname: "DESKTOP-PC",
    osCaption: "Windows 11 Pro",
    timestamp: "2026-02-20T15:22:03Z",
    data: {
      cpuUsage: 45.2,
      ramUsage: 16384,
      // ... další metriky
    }
  }
}
```

## Příklad: Komponenta s grafem

```tsx
import { useHistory } from '../context/useHistory';
import { useEffect, useState } from 'react';

const CpuChart = ({ clientIndex }: { clientIndex: number }) => {
  const { getHistory } = useHistory();
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    // Update chart každou sekundu
    const interval = setInterval(() => {
      const history = getHistory(clientIndex, 60); // Posledních 60 bodů
      
      const formattedData = history.map(point => ({
        time: new Date(point.timestamp),
        value: point.data.data.cpuUsage
      }));
      
      setChartData(formattedData);
    }, 1000);

    return () => clearInterval(interval);
  }, [clientIndex, getHistory]);

  return (
    <div className="cpu-chart">
      {/* Zde by byl váš chart component (např. recharts, chart.js) */}
      <pre>{JSON.stringify(chartData, null, 2)}</pre>
    </div>
  );
};

export default CpuChart;
```

## Výhody řešení

✅ **In-memory storage** - Žádné zápisy na disk, maximální rychlost  
✅ **Automatická správa** - Sliding window automaticky udržuje limit  
✅ **Per-client historie** - Každý klient má vlastní historii  
✅ **Type-safe** - Plná TypeScript podpora  
✅ **Jednoduchá integrace** - Context API pattern  

## Výkon

- **Paměť**: ~10-50 KB na klienta (100 bodů)
- **Rychlost**: O(1) pro přidání, O(N) pro čtení
- **Ideální pro**: Grafy, trendy, real-time monitoring

## Alternativy

Pokud potřebujete persistenci dat:
- **sessionStorage** - Přežije refresh, ale ne zavření tabu
- **localStorage** - Persistentní, ale overhead při zápisu
- **IndexedDB** - Pro velké objemy dat
- **Backend** - Pro dlouhodobé uchování
