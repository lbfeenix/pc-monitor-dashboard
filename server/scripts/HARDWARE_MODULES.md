# Hardware Monitoring Modules

Hardware monitoring is now split into three specialized modules for better organization:

## Module Structure

### 1. `hardware-static.ps1`
**Purpose:** Collects static hardware information that rarely changes

**Function:** `Update-StaticInfo`

**Data collected:**
- CPU specifications (name, cores, cache, architecture)
- RAM module details (capacity, speed, manufacturer, type)
- GPU static information (model, memory, driver version)
- Network adapter configuration (MAC, IP, link speed)
- Physical disk information (model, interface, serial number)

**Update frequency:** On startup and every 5 minutes (300 seconds)

### 2. `hardware-smart.ps1`
**Purpose:** Collects S.M.A.R.T. data for disk health monitoring

**Function:** `Update-SmartData`

**Data collected:**
- Disk temperature
- Failure prediction status
- Health status and reason

**Update frequency:** Every 30 seconds

### 3. `hardware-dynamic.ps1`
**Purpose:** Collects real-time hardware metrics

**Function:** `Update-HardwareData`

**Data collected:**
- CPU load and frequency
- RAM usage
- Disk I/O statistics (read/write speed, busy percentage)
- GPU utilization (memory, load, temperature, power)
- Network bandwidth (sent/received bytes per second)

**Update frequency:** Based on configured refresh interval (default 2 seconds)

## Benefits of This Structure

1. **Better organization** - Each module has a clear, single responsibility
2. **Easier maintenance** - Finding and updating specific functionality is simpler
3. **Performance optimization** - Static data can be cached longer
4. **Code readability** - Smaller files are easier to understand and navigate
5. **No logic changes** - All existing functionality remains exactly the same

## Loading Order

The modules are loaded in `agent.ps1` in this order:
1. `functions.ps1` (utilities and logging)
2. `hardware-static.ps1` (static info collection)
3. `hardware-smart.ps1` (S.M.A.R.T. data collection)
4. `hardware-dynamic.ps1` (real-time metrics collection)
5. `endpoints.ps1` (HTTP endpoints)

## Global Variables

All modules share these global variables:
- `$Global:StaticInfo` - Static hardware information
- `$Global:SmartData` - Current S.M.A.R.T. data  
- `$Global:CachedData` - Latest complete hardware snapshot
- `$Global:LastStaticUpdate` - Timestamp of last static update
- `$Global:LastSmartUpdate` - Timestamp of last S.M.A.R.T. update
- `$Global:LastUpdate` - Timestamp of last dynamic update
- `$Global:HasNvidiaSmi` - Whether nvidia-smi is available
