import { BrowserRouter, Route, Routes } from 'react-router'

import Home from './pages/Home'
import Room from './pages/Room'

const App = () => (
  <BrowserRouter>
    <div className="app">
      <div className="col">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/room/:code" element={<Room />} />
        </Routes>
      </div>
    </div>
  </BrowserRouter>
)

export default App
