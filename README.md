# PC Monitor Dashboard

Full-stack monitoring dashboard for Windows systems with real-time system statistics.

## 🏗️ Project Structure

```
dashboard/
├── client/          # React + Vite frontend application
├── server/          # PowerShell monitoring scripts
└── docs/            # Documentation
```

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+ (for client)
- **PowerShell** 7+ (for server)
- **Windows** (for monitoring scripts)

### Server Setup
```powershell
cd server

# Create configuration
Copy-Item config.example.json config.json
notepad config.json

# Start the agent
cd scripts
.\agent.ps1
```

### Client Setup
```bash
cd client
npm install
npm run dev
```

The client will be available at `http://localhost:5173`

## 📚 Features

- 🖥️ **Real-time PC Monitoring** - CPU, RAM, GPU, Disk usage
- 🌍 **Multi-language Support** - Czech & English (i18next)
- 🎨 **Theme Switcher** - Light & Dark mode
- ⚙️ **Configurable Refresh Rate** - Adjustable update intervals
- 🔒 **Secure Configuration** - External config files not in version control

## 🛠️ Technology Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **TypeScript** - Type safety
- **i18next** - Internationalization
- **CSS Variables** - Dynamic theming

### Backend
- **PowerShell 7+** - HTTP server & monitoring
- **WMI/CIM** - Windows system information
- **nvidia-smi** - NVIDIA GPU monitoring (optional)

## 📖 Documentation

- [Client Documentation](client/README.md)
- [Server Documentation](server/README.md)
- [Setup Guide](docs/SETUP.md)
- [API Documentation](docs/API.md)

## 🔧 Configuration
### Server Configuration
Configuration in `server/config.json`:
```json
{
  "port": 8790,
  "authToken": "your-secure-password",
  "intervalSecondsDynamic": 2
}
```

### Client Configuration
Configuration
Configuration files are stored in `client/public/config.json`:
```json
{
  "UpdateIBoth config files are git-ignored. Use example configs as templates
  "Clients": [
    {
      "host": "localhost",
      "port": 8790,
      "password": "your-password"
    }
  ]
}
```

**Note:** `config.json` is git-ignored. Use `config.example.json` as a template.

## 📝 Development

### Running Development Servers

```bash
# Terminal 1 - PowerShell Server
cd server/scripts
.\agent.ps1

# Terminal 2 - React Client
cd client
npm run dev
```

### Building for Production

```bash
cd client
npm run build
```

## 🎯 Roadmap

- [ ] Weather integration (Open-Meteo API)
- [ ] Google Calendar integration
- [ ] Multi-PC monitoring
- [ ] Historical data charts
- [ ] Email/notification alerts

## 📄 License

MIT

## 👨‍💻 Author

Ladislav Brychta
