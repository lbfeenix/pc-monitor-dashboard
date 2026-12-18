# Client - React Dashboard

Frontend application for monitoring PC systems.

## 🚀 Launch

```bash
# Install dependencies
npm install

# Development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🏗️ Project Structure

```
client/
├── src/
│   ├── components/           # React components
│   │   ├── Monitor.tsx       # Main monitoring component
│   │   ├── LanguageSwitcher.tsx
│   │   ├── ThemeSwitcher.tsx
│   │   └── RefreshIntervalSelector.tsx
│   ├── i18n/                 # Internationalization
│   │   ├── config.ts
│   │   └── locales/
│   │       ├── cs.json       # Czech translations
│   │       └── en.json       # English translations
│   ├── App.jsx               # Main component
│   ├── main.jsx              # Entry point
│   └── index.css             # Global styles
├── public/                   # Public assets
├── config.json               # Private configuration (git-ignored)
├── config.example.json       # Example configuration
├── dashboard-api.mjs         # Local API gateway
└── index.html
```

## 📋 Features

### 🌍 Internationalization (i18next)
- Czech and English support
- Automatic language detection
- Preference storage in localStorage

### 🎨 Themes
- Light and dark mode
- Automatic system preference detection
- CSS variables for dynamic styles

### ⚙️ Configuration
- External `config.json` for server settings
- Adjustable refresh interval
- User preference storage

## 🔧 Configuration

### `config.json` (private server-side file)
```json
{
  "intervalSecondsDynamic": 2,
  "clients": [
    {
      "host": "localhost",
      "port": 8790,
      "password": "your-password"
    }
  ]
}
```


## 📦 Dependencies

### Core
- **React 18** - UI framework
- **Vite** - Build tool & dev server

### i18n
- **i18next** - Internacionalizace
- **react-i18next** - React integrace
- **i18next-browser-languagedetector** - Detekce jazyka

### Dev Dependencies
- **ESLint** - Linting
- **@vitejs/plugin-react** - React support for Vite

## 🎯 API Endpoints

Client communicates with PowerShell server via HTTP:

### GET `/status`
Headers:
- `X-Auth: password` - Authentication
- `Content-Type: application/json`

Response:
```json
{
  "hostname": "PC-NAME",
  "osCaption": "Windows 11 Pro",
  "timestamp": "2026-02-16T12:00:00",
  "data": {
    "cpu": { "usage": 45, "temp": 55 },
    "ram": { "used": 8192, "total": 16384 },
    "gpu": [...],
    "disk": [...]
  }
}
```

## 🚀 Deployment

### Build
```bash
npm run build
```

Build output is in `dist/` folder.

### Preview
```bash
npm run preview
```

### Production
- Deploy contents of `dist/` folder to web server
- Make sure `config.json` is properly configured
- Server must be accessible from client

## 🔒 Security

- `config.json` is in `.gitignore`
- Keep agent passwords in the private server-side `client/config.json` file
- CORS must be properly configured on server
- Use HTTPS in production

## 📝 Development of New Features

### Adding New Component
1. Create `src/components/MyComponent.tsx`
2. Import into `App.jsx`
3. Add necessary translations to `i18n/locales/`

### Adding New Language
1. Create `src/i18n/locales/sk.json`
2. Add to `src/i18n/config.ts`
3. Update `LanguageSwitcher.tsx`

## 🐛 Troubleshooting

### Port already in use
```bash
# Change port in package.json or vite.config.js
npm run dev -- --port 3000
```

### Cannot connect to server
- Check that server is running
- Verify `config.json` settings
- Check server CORS settings

The local Vite server provides `/api/config` and `/api/clients/:index/:endpoint` in development and preview. It reads `client/config.json` privately. Keep the configuration outside `public` and `dist`. Remote agents should use HTTPS with a trusted certificate. See the root README for configuration and migration details.
