# Setup Guide

Complete guide for setting up PC Monitor Dashboard project.

## 📋 Requirements

### System Requirements
- **Windows 10/11** (for monitoring)
- **PowerShell 7+** (server)
- **Node.js 20.19+ or 22.12+** (client)
- **Git** (version control)

### Recommended
- **VS Code** or other editor
- **PowerShell Extension** for VS Code
- **ESLint Extension** for VS Code

## 🚀 Installation

### 1. Clone Repository

```bash
git clone https://github.com/lbfeenix/pc-monitor-dashboard.git
cd pc-monitor-dashboard
```

### 2. Server Setup

```powershell
cd server

# Copy your PowerShell scripts to scripts/
# Make sure you have agent.ps1

# Start server
.\scripts\agent.ps1
```

Server will run on `http://localhost:8790`

### 3. Client Setup

```bash
cd client

# Install dependencies
npm install

# Create configuration file
cp config.example.json config.json

# Edit config.json with your details
# {
#   "intervalSecondsDynamic": 2,
#   "clients": [
#     {
#       "host": "127.0.0.1",
      "scheme": "http",
#       "port": 8790,
#       "password": "your-password"
#     }
#   ]
# }

# Start dev server
npm run dev
```

Client will run on `http://localhost:5173`

### 4. Verification

1. Open `http://localhost:5173` in browser
2. You should see monitoring dashboard
3. Data should update according to configured interval

## 🔧 Configuration

### Server Configuration

Edit `server/config.json` using `server/config.example.json` as a template. Set the port, a unique authentication token and the allowed source IPs. The default HTTP listener is local only. Remote systems should use HTTPS, or explicitly enable `allowInsecureHttp` in both configurations for a trusted isolated LAN.

### Client Configuration

Edit `client/config.json`:

```json
{
  "intervalSecondsDynamic": 2,
  "clients": [
    {
      "host": "127.0.0.1",
      "scheme": "http",
      "port": 8790,
      "password": "your-password"
    }
  ]
}
```

**Important:** `config.json` is in `.gitignore` - never commit it!

## 🌐 Multi-PC Monitoring

For monitoring multiple computers:

### 1. Install Server on Each PC

```powershell
# On each PC run
cd server
.\scripts\agent.ps1
```

### 2. Update Client Config

```json
{
  "intervalSecondsDynamic": 2,
  "clients": [
    {
      "host": "192.168.1.100",
      "scheme": "https",
      "port": 8790,
      "password": "pc1-password"
    },
    {
      "host": "192.168.1.101",
      "scheme": "https",
      "port": 8790,
      "password": "pc2-password"
    }
  ]
}
```

### 3. Firewall Rules

On each monitored PC:

```powershell
New-NetFirewallRule `
  -DisplayName "Monitor Server" `
  -Direction Inbound `
  -LocalPort 8790 `
  -Protocol TCP `
  -Action Allow
```

## 🔒 Security

### Development
For development it's OK to use:
- HTTP on loopback; explicitly enable legacy HTTP only for trusted isolated LANs
- Unique authentication token
- `localhost` or local IP

### Production
For production **ALWAYS**:
- ✅ HTTPS with valid certificate
- ✅ Strong passwords (min 16 characters)
- ✅ Limited CORS to specific origin
- ✅ Firewall rules
- ✅ VPN or tunneling for remote access

## 🐛 Troubleshooting

### Server won't start

```powershell
# Check port
Get-NetTCPConnection -LocalPort 8790

# Check PowerShell version
$PSVersionTable.PSVersion
# Should be 7.x
```

### Client cannot connect

1. Check that server is running
2. Verify `config.json` - correct host/port/password
3. Check firewall
4. Check CORS in server

### Permission errors

Run PowerShell as **Administrator**:
```powershell
Start-Process pwsh -Verb RunAs
```

### Node.js errors

```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## 📚 Next Steps

- [API Documentation](API.md)
- [Client README](../client/README.md)
- [Server README](../server/README.md)

## 💡 Tips

### VS Code Tasks

Add to `.vscode/tasks.json`:

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Start Server",
      "type": "shell",
      "command": "pwsh",
      "args": ["-File", "server/scripts/agent.ps1"],
      "problemMatcher": []
    },
    {
      "label": "Start Client",
      "type": "shell",
      "command": "npm",
      "args": ["run", "dev"],
      "options": {
        "cwd": "${workspaceFolder}/client"
      },
      "problemMatcher": []
    }
  ]
}
```

### Auto-start Server

Create scheduled task in Windows:
```powershell
$action = New-ScheduledTaskAction -Execute "pwsh.exe" -Argument "-File C:\path\to\server\scripts\agent.ps1"
$trigger = New-ScheduledTaskTrigger -AtStartup
Register-ScheduledTask -TaskName "MonitorServer" -Action $action -Trigger $trigger -RunLevel Highest
```
