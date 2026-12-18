# 🎉 Server Integration Complete!

PowerShell monitoring scripts from `C:\monitor\` were successfully integrated into the monorepo structure.

## ✅ What Was Done

### 1. Copied PowerShell Scripts
```
C:\monitor\*.ps1 → server/scripts/
```

**Copied files:**
- ✅ `agent.ps1` (4,709 bytes) - Main HTTP server
- ✅ `endpoints.ps1` (8,033 bytes) - HTTP endpoint handlers
- ✅ `functions.ps1` (4,713 bytes) - Utility functions
- ✅ `hardware-static.ps1` - Static hardware info collection
- ✅ `hardware-smart.ps1` - S.M.A.R.T. disk data collection
- ✅ `hardware-dynamic.ps1` - Real-time metrics collection
- ✅ `task.ps1` (939 bytes) - Windows scheduled task setup

**Note:** Original `hardware.ps1` (10,239 bytes) was split into three specialized modules for better organization.

### 2. Copied Configuration Files
```
C:\monitor\ → server/
```

- ✅ `config.example.json` - Vzorová konfigurace
- ✅ `index.html` - Testovací HTML stránka

### 3. Upraveny cesty v agent.ps1
- ✅ Config path: `server/config.json` (místo `server/scripts/config.json`)
- ✅ Log path: `server/agent.log` (místo `server/scripts/agent.log`)

### 4. Created Documentation
- ✅ `server/README.md` - Complete server documentation
- ✅ `server/scripts/README.md` - Details about individual scripts
- ✅ `server/.gitignore` - Git ignore for server-specific files

### 5. Updated Main Documentation
- ✅ Root `README.md` - Updated server information
- ✅ `QUICKSTART.md` - Updated launch instructions
- ✅ `docs/SETUP.md` - Complete setup guide

## 📁 Finální struktura

```
dashboard/
├── server/
│   ├── scripts/
│   │   ├── agent.ps1               ✅ Main HTTP server
│   │   ├── endpoints.ps1           ✅ Endpoint handlers
│   │   ├── functions.ps1           ✅ Utility functions
│   │   ├── hardware-static.ps1     ✅ Static hardware info
│   │   ├── hardware-smart.ps1      ✅ S.M.A.R.T. disk data
│   │   ├── hardware-dynamic.ps1    ✅ Real-time metrics
│   │   ├── task.ps1                ✅ Scheduled task setup
│   │   ├── HARDWARE_MODULES.md     ✅ Hardware modules docs
│   │   └── README.md               ✅ Scripts documentation
│   ├── config.example.json         ✅ Example config
│   ├── index.html                  ✅ Test page
│   ├── .gitignore               ✅ Server gitignore
│   └── README.md                ✅ Server documentation
│
├── client/                      ✅ React application
├── docs/                        ✅ Documentation
├── README.md                    ✅ Main README
├── QUICKSTART.md                ✅ Quick start guide
└── dashboard.code-workspace     ✅ VS Code workspace
```

## 🚀 How to Run

### 1. Create Server Config

```powershell
cd server
Copy-Item config.example.json config.json
notepad config.json
```

**Edit these values:**
```json
{
  "port": 8790,
  "authToken": "your-secure-password",
  "intervalSecondsDynamic": 2
}
```

### 2. Start Server

```powershell
cd scripts
.\agent.ps1
```

**Output:**
```
[2026-02-16 13:00:00] Server started on port 8790
[2026-02-16 13:00:00] NVIDIA SMI detected: True
[2026-02-16 13:00:00] Listening...
```

### 3. Test Server

```powershell
# Health check
$headers = @{ "X-Auth" = "your-password" }
Invoke-RestMethod http://localhost:8790/health -Headers $headers
# OK

# Get status
$headers = @{ "X-Auth" = "your-password" }
Invoke-RestMethod http://localhost:8790/status -Headers $headers
```

### 4. Start Client

```bash
cd client
npm install
cp config.example.json config.json
# Edit config.json - set password to match server authToken
npm run dev
```

### 5. Open in Browser

```
http://localhost:5173
```

## 🎯 API Endpoints

Server provides these endpoints:

### Protected (require X-Auth header)
- `GET /status` - Current system metrics (cached)
- `GET /static` - Static information (hostname, OS)
- `GET /health` - Health check
- `GET /config` - Configuration settings
- `POST /config` - Update configuration (update interval)
- `POST /shutdown` - Safe server shutdown
- `POST /restart` - Safe server restart

## 📊 Monitored Metrics

### CPU
- Usage percentage
- Temperature
- Frequency (current/max)
- Core and thread count

### RAM
- Used/Total/Available memory
- Usage percentage

### GPU (NVIDIA)
- Name/Model
- Temperature
- Usage percentage
- Memory usage
- Fan speed
- Power usage

**Requirements:** NVIDIA GPU + nvidia-smi in PATH

### Disks
- Drive letters
- Volume labels
- Used/Total/Free space
- Usage percentage

### Network
- Bytes sent/received
- Current speed

### System
- Hostname
- OS name and version
- System uptime

## 🔒 Security

### Development
- ✅ HTTP is OK for localhost
- ✅ Use a unique authentication token
- ✅ Keep CORS disabled when using the dashboard API

### Production
- ⚠️ Use HTTPS
- ⚠️ Strong passwords (16+ characters)
- ⚠️ Specific CORS origin
- ⚠️ IP filtering
- ⚠️ Firewall rules

## 🔄 Auto-start

For automatic launch at boot:

```powershell
# Run as Administrator
cd server/scripts
.\task.ps1
```

This creates a Windows Scheduled Task that starts the server at system boot.

## 📝 Next Steps

### 1. Configure Both Files
- ✅ `server/config.json` - Server configuration
- ✅ `client/config.json` - Client configuration

### 2. Test Functionality
- ✅ Server running on port 8790
- ✅ Client connects to server
- ✅ Data updates

### 3. Commit to Git
```bash
git add .
git commit -m "Add PowerShell monitoring server scripts"
git push
```

### 4. (Optional) Setup for Multiple PCs
Add more clients to `client/config.json`:
```json
{
  "clients": [
    { "host": "192.168.1.100", "scheme": "https", "port": 8790, "password": "pass1" },
    { "host": "192.168.1.101", "scheme": "https", "port": 8790, "password": "pass2" }
  ]
}
```

## 🐛 Troubleshooting

### Server won't start
```powershell
# Run as Administrator
Start-Process pwsh -Verb RunAs
cd server/scripts
.\agent.ps1
```

### Port already in use
```powershell
Get-NetTCPConnection -LocalPort 8790
# Terminate process on port
```

### GPU not detected
```powershell
# Check nvidia-smi
nvidia-smi
```

### Config not found
```powershell
# Create config
cd server
Copy-Item config.example.json config.json
```

## 📚 Dokumentace

- 📖 [Server README](server/README.md)
- 📖 [Scripts README](server/scripts/README.md)
- 📖 [API Documentation](docs/API.md)
- 📖 [Setup Guide](docs/SETUP.md)
- 📖 [Quick Start](QUICKSTART.md)

## ✨ Done!

The server is fully integrated and ready to use. Just create the configuration and launch!

```powershell
# Simple start:
cd server
Copy-Item config.example.json config.json
cd scripts
.\agent.ps1
```

Happy monitoring! 🎉
