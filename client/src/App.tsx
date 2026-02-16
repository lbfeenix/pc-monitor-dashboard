import { Monitor } from './components/Monitor'
import './App.css'
import { Header } from './components/Header'

const App = () => {
  return (
    <>
      <Header />
      <main className="app-main">
        <Monitor />
      </main>
    </>
  )
}

export default App
