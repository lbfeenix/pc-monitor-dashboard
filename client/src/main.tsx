import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/themes/theme-variables.css'
import './styles/index.css'
import './styles/themes/tippy-theme.css'
import 'tippy.js/dist/tippy.css';
import App from './App'
import './i18n/config' // Initialize i18n
import { ConfigProvider } from './context/ConfigContext.tsx'
import { HistoryProvider } from './context/HistoryProvider.tsx'
import { DiagnosticsProvider } from './context/DiagnosticsProvider.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element not found')

createRoot(rootElement).render(
  <StrictMode>
    <ConfigProvider>
      <HistoryProvider maxPoints={100}>
        <DiagnosticsProvider maxPoints={100}>
          <App />
        </DiagnosticsProvider>
      </HistoryProvider>
    </ConfigProvider>
  </StrictMode>,
)
