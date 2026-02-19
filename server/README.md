# Server - PowerShell Monitoring Agent

PowerShell HTTP server for collecting and providing system information via REST API.

## 📋 Overview

Agent runs as HTTP server, regularly collects system metrics and provides them via REST API endpoints. Data is cached for efficient access.

## 🏗️ Structure

```
server/
├── scripts/                 # PowerShell scripts
│   ├── agent.ps1            # Main HTTP server
│   ├── endpoints.ps1        # HTTP endpoint handlers
│   ├── hardware-static.ps1  # Static hardware info collection
│   ├── hardware-smart.ps1   # S.M.A.R.T. disk data collection
│   ├── hardware-dynamic.ps1 # Real-time metrics collection
│   ├── functions.ps1        # Utility functions
│   └── task.ps1             # Windows scheduled task setup
├── config.json              # Configuration (git-ignored)
├── config.example.json      # Example configuration
├── index.html               # Test HTML page
└── README.md
```

## 🚀 Quick Start

### 1. Create Configuration

```powershell
cd server
Copy-Item config.example.json config.json
notepad config.json
```

Set `authToken` to your password!

### 2. Start Server

```powershell
cd scripts
.\agent.ps1
```

Server will run on `http://localhost:8787` (or as configured).

### 3. Test

```powershell
# Health check
$headers = @{ "X-Auth" = "your-password" }
Invoke-RestMethod http://localhost:8787/health -Headers $headers

# Get status
$headers = @{ "X-Auth" = "your-password" }
Invoke-RestMethod http://localhost:8787/status -Headers $headers
```

## 🔧 Configuration

### server/config.json

```json
{
  "port": 8787,
  "authToken": "your-secure-password",
  "allowedIPs": [],
  "allowedSubnet": "192.168.1.*",
  "enableCORS": true,
  "allowedOrigin": "*",
  "updateIntervalSeconds": 2,
  "updateStaticIntervalSeconds": 60,
  "updateConfigIntervalSeconds": 60,
  "logFile": "agent.log"
}
```

### Parameters

| Parameter | Type | Description |
|----------|-----|-------|
| port | number | HTTP server port |
| authToken | string | Password for X-Auth header |
| allowedIPs | array | Allowed IP addresses ([] = all) |
| allowedSubnet | string | Allowed subnet mask |
| enableCORS | boolean | Enable CORS |
| allowedOrigin | string | CORS origin ("*" or URL) |
| updateIntervalSeconds | number | Cache update interval (s) |
| updateStaticIntervalSeconds | number | Static data interval (s) |
| updateConfigIntervalSeconds | number | Config reload interval (s) |
| logFile | string | Log file name |

## 📡 API Endpoints

See [API Documentation](../docs/API.md) for details.

### Main Endpoints

- `GET /status` - Current system metrics
- `GET /static` - Static info (hostname, OS)
- `GET /health` - Health check
- `GET /config` - Configuration settings
- `POST /config` - Update configuration (update interval)
- `GET /shutdown` - Server shutdown
- `GET /restart` - Server restart

### Authentication

All endpoints require:

```http
X-Auth: your-password
```

## 🖥️ Monitored Metrics

### CPU
- Usage percentage
- Temperature (if available)
- Frequency (current/max)
- Core count
- Thread count

### RAM
- Used/Total/Available memory (bytes)
- Usage percentage
- Swap info

### GPU (NVIDIA)
- Name/Model
- Temperature
- Usage percentage
- Memory usage
- Fan speed
- Power usage

**Requirements:**
- NVIDIA GPU
- NVIDIA drivers installed
- `nvidia-smi` in PATH

### Disky
- Drive letters
- Volume labels
- Used/Total/Free space
- Usage percentage
- Drive type (SSD/HDD)

### Network
- Bytes sent/received
- Current speed
- Adapter info

### System
- Hostname
- OS name and version
- Uptime
- Boot time

## 🔒 Security

### Development
```json
{
  "authToken": "test123",
  "allowedOrigin": "*",
  "allowedIPs": []
}
```

### Production
```json
{
  "authToken": "long-secure-password-here",
  "allowedOrigin": "https://your-dashboard.com",
  "allowedIPs": ["10.0.0.100", "10.0.0.101"],
  "allowedSubnet": "10.0.0.*"
}
```

### Firewall

```powershell
# Allow port in firewall
New-NetFirewallRule `
  -DisplayName "Monitor Server" `
  -Direction Inbound `
  -LocalPort 8787 `
  -Protocol TCP `
  -Action Allow
```

## 🔄 Auto-start at Boot

### Windows Scheduled Task

```powershell
# Run as Administrator
cd scripts
.\task.ps1
```

This creates a scheduled task that starts server at Windows boot.

### Verification

```powershell
Get-ScheduledTask -TaskName "MonitorAgent"
```

### Removal

```powershell
Unregister-ScheduledTask -TaskName "MonitorAgent" -Confirm:$false
```

## 📝 Logging

Logs are in `agent.log`:

```
[2026-02-16 12:34:56] Server started on port 8787
[2026-02-16 12:35:00] Request from 192.168.1.100: GET /status
[2026-02-16 12:35:05] Config reloaded
[2026-02-16 12:36:00] NVIDIA SMI detected: True
```

### Log Rotation

Logs are not automatically rotated. For large log files:

```powershell
# Delete old log
Remove-Item agent.log

# Or archive
Move-Item agent.log "agent-$(Get-Date -Format 'yyyyMMdd').log"
```

## 🐛 Troubleshooting

### Server won't start

```powershell
# Zkontroluj že port není používán
Get-NetTCPConnection -LocalPort 8787

# Spusť jako Administrator
Start-Process pwsh -Verb RunAs
```

### GPU nebyla detekována

```powershell
# Zkontroluj nvidia-smi
nvidia-smi

# Pokud není v PATH, přidej
$env:Path += ";C:\Program Files\NVIDIA Corporation\NVSMI"
```

### High CPU usage

Increase `updateIntervalSeconds` in config:
```json
{
  "updateIntervalSeconds": 5
}
```

### Memory leak

Restart server periodically via scheduled task or monitoring.

## 📚 Further Reading

- [Scripts README](scripts/README.md) - Details about individual scripts
- [API Documentation](../docs/API.md) - API reference
- [Setup Guide](../docs/SETUP.md) - Installation guide

## 💡 Tips

### Performance

- Increase `updateIntervalSeconds` for lower load
- Cached data is efficient even with high traffic
- Static info updates less frequently

### Monitoring Multiple PCs

Install agent on each PC and add all in client configuration:

```json
{
  "Clients": [
    { "host": "192.168.1.100", "port": 8787, "password": "pass1" },
    { "host": "192.168.1.101", "port": 8787, "password": "pass2" }
  ]
}
```

### Remote Access

For secure remote access use:
- VPN (WireGuard, OpenVPN)
- SSH tunnel
- Cloudflare Tunnel
- Tailscale

**NEVER** expose the agent directly to the internet without HTTPS and strong authentication!
