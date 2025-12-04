import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { RootStoreProvider } from './stores/RootStore'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ChatPage from './pages/ChatPage'
import ReportPage from './pages/ReportPage'
import SpacesPage from './pages/SpacesPage'
import SpaceDetailPage from './pages/SpaceDetailPage'

function App() {
  return (
    <RootStoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="spaces" element={<SpacesPage />} />
            <Route path="spaces/:spaceId" element={<SpaceDetailPage />} />
            <Route path="spaces/:spaceId/report" element={<ReportPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="report" element={<ReportPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </RootStoreProvider>
  )
}

export default App
