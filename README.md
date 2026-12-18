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
- **Node.js** 20.19+ or 22.12+ (for client)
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
cp config.example.json config.json
# Edit config.json with the matching agent token
npm run dev
```

The client will be available at `http://127.0.0.1:5173`.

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
Configuration is stored privately in `client/config.json`:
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

## Testing

```powershell
pwsh -NoProfile -File tests/config.test.ps1
node --test tests/dashboard-api.test.mjs tests/monitor-payload.test.mjs
node --test tests/agent.integration.test.mjs
```

The agent integration test uses mock hardware data and a temporary loopback HTTP listener. Windows must permit the current user to create that listener. It does not access the configured monitoring agents.

## Secure local deployment

Run the dashboard on the computer where its browser is used (`npm run dev:client` or, after building, `npm run preview:client`). The dashboard API reads `client/config.json` on the server and forwards monitoring requests to configured agents. The browser receives host names and ports only. Do not copy the private configuration into `public` or `dist`.

- For the local agent, use `scheme: "http"`, host `127.0.0.1`, and the default loopback listener.
- For a remote agent, set `scheme: "https"` in both configurations and configure a trusted TLS certificate and HTTPS URL reservation for the agent port in Windows HTTP.sys. The certificate must match the configured host name. Keep the agent IP allowlist restricted to the dashboard machine.
- A legacy LAN installation can explicitly enable `allowInsecureHttp: true` both on the remote agent and its dashboard client entry. This sends credentials and hardware data in clear text, so use only a trusted isolated network.
- Replace the example authentication token with a unique strong token and use the exact same case in the private dashboard configuration. The agent refuses an empty token or the example placeholder.
- The bundled dashboard server is intended for local use only. An authenticated HTTPS deployment is required for remote dashboard access.

### HTTP and HTTPS configuration examples

| Connection | Agent `scheme` | Agent `allowInsecureHttp` | Dashboard client `scheme` | Dashboard client `allowInsecureHttp` |
| --- | --- | --- | --- | --- |
| Local computer | `http` | `false` | `http` | `false` |
| Remote computer with TLS | `https` | `false` | `https` | `false` |
| Trusted isolated LAN, explicitly allowed | `http` | `true` | `http` | `true` |

For remote agents, use the actual DNS name (for HTTPS, matching the certificate), configured port and token. After changing `scheme` or `port` in `server/config.json`, restart the agent. When upgrading an existing installation, move `client/public/config.json` to `client/config.json`, remove any old `client/dist/config.json` from deployments, and update the agent on every monitored computer before restarting the dashboard.

The API uses `X-Auth` for authentication, `GET` for monitoring and `POST` for configuration, restart and shutdown. Refer to [the agent setup](server/scripts/README.md) for Windows listener configuration.

## 📄 License

MIT. Bundled Font Awesome Free assets retain their [original licenses](https://fontawesome.com/license/free).

## 👨‍💻 Author

Ladislav Brychta
