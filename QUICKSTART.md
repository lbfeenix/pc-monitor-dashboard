# Quick Start Guide

Quick guide for immediate project launch.

## ⚡ 5-Minute Setup

### 1️⃣ Clone Repository

```bash
git clone https://github.com/lbfeenix/pc-monitor-dashboard.git
cd pc-monitor-dashboard
```

### 2️⃣ Server Setup

```powershell
cd server

# Create config from example
Copy-Item config.example.json config.json

# Edit config with your settings
notepad config.json
```
Replace `your-password-here` with the same unique strong token in the agent and dashboard configurations.

**Minimální config:**
```json
{
  "port": 8790,
  "authToken": "your-password-here",
  "scheme": "http",
  "allowInsecureHttp": false,
  "enableCORS": false,
  "allowedOrigin": ""
}
```

### 3️⃣ Client Setup

```bash
cd client

# Install dependencies
npm install

# Create config
cp config.example.json config.json

# Edit config with your settings
notepad config.json
```

**Minimální config:**
```json
{
  "intervalSecondsDynamic": 2,
  "clients": [
    {
      "host": "localhost",
      "port": 8790,
      "password": "your-password-here"
    }
  ]
}
```

### 4️⃣ Launch

**Terminal 1 - Server:**
```powershell
cd server/scripts
.\agent.ps1
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

### 5️⃣ Open in Browser

```
http://localhost:5173
```

## ✅ Verification

If everything works correctly, you should see:

1. ✅ Monitoring dashboard in browser
2. ✅ Data updates every 2 seconds
3. ✅ You can switch language (🇨🇿/🇬🇧)
4. ✅ You can switch theme (☀️/🌙)
5. ✅ You can change refresh interval

## 🐛 Troubleshooting?

### Server won't start
```powershell
# Run PowerShell as Administrator
Start-Process pwsh -Verb RunAs
cd C:\path\to\dashboard\server\scripts
.\agent.ps1
```

### Client won't connect
1. Check that server is running: `http://localhost:8790/status`
2. Verify `client/config.json`
3. Check password in `X-Auth` header

### Port already in use
```bash
# Client (change port)
npm run dev -- --port 3000

# Server (modify in agent.ps1)
$Port = 8788
```

## 📚 Further Reading

- [Complete setup guide](docs/SETUP.md)
- [API documentation](docs/API.md)
- [Client README](client/README.md)
- [Server README](server/README.md)

## 💡 Tips

### VS Code
Open project in VS Code:
```bash
code .
```

### Recommended Extensions
- PowerShell
- ESLint
- Prettier

### Keyboard Shortcuts
- `Ctrl+Shift+P` - Command palette
- `Ctrl+` \` - Open terminal
- `F5` - Start debugging

## 🎯 What's Next?

After successful launch, you can:

1. 📊 **Add more PCs** - edit `config.json`
2. 🎨 **Customize appearance** - edit CSS in `client/src/`
3. 🌍 **Add language** - create new file in `client/src/i18n/locales/`
4. 📈 **Add charts** - integrate charting library
5. 🔔 **Add notifications** - implement alerting system

Happy monitoring! 🎉
