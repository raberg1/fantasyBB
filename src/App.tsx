import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LeagueProvider } from './context/LeagueContext';
import { PlayerProvider } from './context/PlayerContext';
import { DraftProvider } from './context/DraftContext';
import { Header } from './components/layout/Header';
import { Navigation } from './components/layout/Navigation';
import { SetupPage } from './pages/SetupPage';
import { ImportPage } from './pages/ImportPage';
import { DraftPage } from './pages/DraftPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { ExportPage } from './pages/ExportPage';

function App() {
  return (
    <LeagueProvider>
      <PlayerProvider>
        <DraftProvider>
          <BrowserRouter>
            <div className="min-h-screen bg-gray-50">
              <Header />
              <Navigation />
              <main className="container mx-auto px-4 py-8 max-w-7xl">
                <Routes>
                  <Route path="/" element={<Navigate to="/setup" replace />} />
                  <Route path="/setup" element={<SetupPage />} />
                  <Route path="/import" element={<ImportPage />} />
                  <Route path="/draft" element={<DraftPage />} />
                  <Route path="/analysis" element={<AnalysisPage />} />
                  <Route path="/export" element={<ExportPage />} />
                </Routes>
              </main>
            </div>
          </BrowserRouter>
        </DraftProvider>
      </PlayerProvider>
    </LeagueProvider>
  );
}

export default App;
