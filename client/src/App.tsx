import { Monitor } from './components/Monitor'
import './App.css'
import { Header } from './components/Header'
import { Footer } from './components/Footer'

const App = () => {
  return (
    <>
      <Header />
      <main className="app-main">
        <Monitor />
      </main>
      <Footer />
    </>
  )
}

export default App
