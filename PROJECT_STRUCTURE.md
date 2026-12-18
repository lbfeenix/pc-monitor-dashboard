# Project Structure

```
dashboard/
│
├── README.md                         # Main project documentation
├── package.json                      # Root package.json for monorepo scripts
├── .gitignore                        # Git ignore rules
│
├── client/                           # React Frontend Application
│   ├── src/
│   │   ├── components/
│   │   │   ├── Monitor.tsx           # Main monitoring component
│   │   │   ├── LanguageSwitcher.tsx  # Language selector
│   │   │   ├── ThemeSwitcher.tsx     # Theme toggle
│   │   │   └── RefreshIntervalSelector.tsx
│   │   ├── i18n/                     # Internationalization
│   │   │   ├── config.ts
│   │   │   ├── locales/
│   │   │   │   ├── cs.json           # Czech translations
│   │   │   │   └── en.json           # English translations
│   │   │   └── README.md
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/                       # Public assets
│   ├── config.json                   # Private configuration (git-ignored)
│   ├── config.example.json           # Example configuration
│   ├── dashboard-api.mjs             # Local API gateway
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── eslint.config.js
│   └── README.md                     # Client documentation
│
├── server/                           # PowerShell Backend
│   ├── scripts/                      # PowerShell scripts
│   │   ├── README.md                 # Where to put your scripts
│   │   ├── agent.ps1                 # HTTP agent
│   │   └── Monitor.ps1               # Monitoring functions (to be added)
│   ├── modules/                      # PowerShell modules
│   ├── tests/                        # Tests
│   └── README.md                     # Server documentation
│
└── docs/                             # Project documentation
    ├── SETUP.md                      # Setup guide
    └── API.md                        # API documentation
```

## What's Next?

### 1. Copy Your PowerShell Scripts
```powershell
# Copy your existing PowerShell scripts to:
server/scripts/agent.ps1
server/scripts/Monitor.ps1
# and any other scripts you have
```

### 2. Test the Client
```bash
cd client
npm install
npm run dev
```

### 3. Update Configuration
```bash
# Edit client/config.json with your settings
```

### 4. Git Initialization (if not done)
```bash
git add .
git commit -m "Reorganize project to monorepo structure"
```

## Git Status Check

The following are git-ignored (won't be committed):
- `client/config.json` (sensitive data)
- `client/node_modules/` (dependencies)
- `client/dist/` (build output)
- `server/logs/` (log files)
- `.env` files (environment variables)

## Root Commands

From the project root, you can now use:

```bash
# Install client dependencies
npm run install:client

# Start development client
npm run dev:client

# Build client for production
npm run build:client

# Start PowerShell server
npm run server
```

## VS Code Workspace

Consider creating a `.code-workspace` file for better multi-root support:

```json
{
  "folders": [
    {
      "name": "Root",
      "path": "."
    },
    {
      "name": "Client",
      "path": "client"
    },
    {
      "name": "Server",
      "path": "server"
    }
  ],
  "settings": {}
}
```
