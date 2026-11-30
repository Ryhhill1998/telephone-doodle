import { BrowserRouter, Route, Routes } from 'react-router'

import Home from './pages/Home'
import Room from './pages/Room'
import Sandbox from './pages/Sandbox'

const App = () => (
  <BrowserRouter>
    <div className="app">
      <div className="col">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/room/:code" element={<Room />} />
          {import.meta.env.DEV && <Route path="/sandbox" element={<Sandbox />} />}
        </Routes>
      </div>
    </div>
  </BrowserRouter>
)

export default App
