import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import 'tippy.js/dist/tippy.css';
import App from './App'
import './i18n/config' // Initialize i18n
import { ConfigProvider } from './context/ConfigContext.tsx'
import { HistoryProvider } from './context/HistoryProvider.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element not found')

createRoot(rootElement).render(
  <StrictMode>
    <ConfigProvider>
      <HistoryProvider maxPoints={100}>
        <App />
      </HistoryProvider>
    </ConfigProvider>
  </StrictMode>,
)
