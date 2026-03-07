# Server Scripts

PowerShell monitoring scripts for collecting system information.

## 📁 Files

### agent.ps1
Main HTTP server script that:
- Listens on configured port (default: 8790)
- Processes HTTP requests
- Caches system data
- Implements authentication via `X-Auth` header (for GET also supports `?auth=` query)
- Supports CORS for development

### endpoints.ps1
Defines HTTP endpoints:
- `/status` - Current system information (cached)
- `/static` - Static information (hostname, OS, etc.)
- `/health` - Health check endpoint
- `/config` - Reading and updating configuration (update interval)
- `/shutdown` - Safe server shutdown
- `/restart` - Safe server restart

### hardware-static.ps1
Functions for collecting static hardware information:
- CPU specifications (cores, cache, architecture)
- RAM module details (capacity, speed, manufacturer)
- GPU static information (model, memory, driver)
- Network adapter configuration
- Physical disk information

### hardware-smart.ps1
Functions for collecting S.M.A.R.T. disk data:
- Disk temperature
- Failure prediction status
- Health status

### hardware-dynamic.ps1
Functions for collecting real-time hardware metrics:
- CPU usage and frequency
- RAM usage and utilization
- GPU metrics (NVIDIA via nvidia-smi)
- Disk I/O statistics and usage
- Network bandwidth statistics

### functions.ps1
Helper functions:
- `Write-Log` - Logging to file
- `Get-ConfigValue` - Configuration value getter
- `Load-Config` - Load configuration from file
- `Save-Config` - Save configuration to file
- Other utility functions

### task.ps1
PowerShell script for creating Scheduled Task in Windows.
Enables automatic server launch at system startup.

## 🚀 Launch

### Manual Launch

```powershell
cd server/scripts
.\agent.ps1
```

Server will run on `http://localhost:8790` (or as configured).

### Launch as Service

```powershell
# Create scheduled task (requires Admin rights)
.\task.ps1
```

This creates a scheduled task that starts server at Windows boot.

## 🔧 Configuration

Server uses configuration file in `server/config.json`.

### Creating Configuration

```powershell
# Copy example config
Copy-Item config.example.json config.json

# Edit values
notepad config.json
```

### Configuration Parameters

```json
{
  "port": 8790,
  "authToken": "your-secure-password",
  "allowedIPs": [],
  "allowedSubnet": "192.168.1.*",
  "enableCORS": true,
  "allowedOrigin": "*",
  "intervalSecondsDynamic": 2,
  "intervalSecondsStatic": 60,
  "intervalSecondsConfig": 60,
  "logFile": "agent.log"
}
```

**Parameters:**
- `port` - Port on which server listens
- `authToken` - Password for authentication (X-Auth header)
- `allowedIPs` - Array of allowed IP addresses (empty = all)
- `allowedSubnet` - Allowed subnet (e.g. "192.168.1.*")
- `enableCORS` - Enable CORS (for development)
- `allowedOrigin` - CORS origin ("*" = all, for production set specific)
- `intervalSecondsDynamic` - Cached data update interval (seconds)
- `intervalSecondsStatic` - Static data update interval
- `intervalSecondsConfig` - Configuration check interval
- `logFile` - Log file name

## 📡 API Endpoints

### GET `/status`
Returns cached system data.

**Headers:**
- `X-Auth: password` - Required authentication

**Alternative auth for browser polling:**
- Query parameter `?auth=password` (supported for GET endpoints)

**Response:**
```json
{
  "data": {
    "cpu": { /* CPU metrics */ },
    "ram": { /* RAM metrics */ },
    "gpu": [ /* GPU metrics */ ],
    "disk": [ /* Disk metrics */ ],
    "network": { /* Network metrics */ }
  },
  "timestamp": "2026-02-16T12:34:56Z",
  "timestampServer": "2026-02-16T12:34:58Z"
}
```

### GET `/static`
Returns static system information (hostname, OS, etc.).

### GET `/health`
Health check - returns "OK" if server is running.

### GET `/config`
Returns server configuration settings.

### POST `/config`
Updates server configuration settings (data update interval).

**Body:**
```json
{
  "intervalSecondsDynamic": 5
}
```

### GET `/shutdown`
Safely shuts down server (requires authentication).

### GET `/restart`
Safely restarts server (requires authentication).

## 🔒 Security

### Authentication
For maximum compatibility:
- `POST` endpoints require `X-Auth` header
- `GET` endpoints accept either `X-Auth` header or `?auth=` query parameter

```http
X-Auth: your-password
```

### IP Filtering
You can restrict access by IP:

```json
{
  "allowedIPs": ["192.168.1.100", "192.168.1.101"],
  "allowedSubnet": "192.168.1.*"
}
```

### CORS
For production **ALWAYS** set specific origin:

```json
{
  "enableCORS": true,
  "allowedOrigin": "https://your-dashboard.com"
}
```

## 📝 Logging

Logs are written to `agent.log`:

```
[2026-02-16 12:34:56] Server started on port 8790
[2026-02-16 12:35:00] Request from 192.168.1.100: GET /status
[2026-02-16 12:35:05] Config reloaded
```

## 🐛 Troubleshooting

### Add rule into firewall

```powershell
New-NetFirewallRule -DisplayName "Dashboard 8790" -Direction Inbound -Protocol TCP -LocalPort 8790 -Action Allow
```

### Port already in use

```powershell
# Find process on port
Get-NetTCPConnection -LocalPort 8790 | Select-Object OwningProcess

# Terminate process
Stop-Process -Id <PID>
```

### Permission denied

Run PowerShell as Administrator:
```powershell
Start-Process pwsh -Verb RunAs
cd C:\path\to\dashboard\server\scripts
.\agent.ps1
```

Or grant URL ACL once (then non-admin launch works):
```powershell
# Run once in elevated PowerShell
netsh http add urlacl url=http://+:8790/ user="$env:USERDOMAIN\$env:USERNAME"
```

### NVIDIA GPU not detected

Make sure you have NVIDIA drivers installed and `nvidia-smi` is in PATH:
```powershell
nvidia-smi
```

### WMI/CIM errors

```powershell
# Restart WMI service
Restart-Service Winmgmt
```

## 📚 See Also

- [Server README](../README.md)
- [API Documentation](../../docs/API.md)
- [Setup Guide](../../docs/SETUP.md)
