import { Monitor } from './components/Monitor'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { ThemeSwitcher } from './components/ThemeSwitcher'

function App() {
  return (
    <>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginBottom: '20px' }}>
        <ThemeSwitcher />
        <LanguageSwitcher />
      </div>
      <Monitor />
    </>
  )
}

export default App
