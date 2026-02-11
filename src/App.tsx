import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LeagueProvider } from './context/LeagueContext';
import { PlayerProvider } from './context/PlayerContext';
import { LineupProvider } from './context/LineupContext';
import { QueueProvider } from './context/QueueContext';
import { DraftProvider } from './context/DraftContext';
import { Header } from './components/layout/Header';
import { Navigation } from './components/layout/Navigation';
import { SetupPage } from './pages/SetupPage';
import { ImportPage } from './pages/ImportPage';
import { KeepersPage } from './pages/KeepersPage';
import { DraftPage } from './pages/DraftPage';
import { DraftResultsPage } from './pages/DraftResultsPage';
import { TeamRosterPage } from './pages/TeamRosterPage';
import { MyTeamPage } from './pages/MyTeamPage';
import { ProjectedResultsPage } from './pages/ProjectedResultsPage';
import { QueuePage } from './pages/QueuePage';
import { AnalysisPage } from './pages/AnalysisPage';
import { ExportPage } from './pages/ExportPage';

function App() {
  return (
    <LeagueProvider>
      <PlayerProvider>
        <LineupProvider>
          <QueueProvider>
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
                  <Route path="/keepers" element={<KeepersPage />} />
                  <Route path="/draft" element={<DraftPage />} />
                  <Route path="/draft-results" element={<DraftResultsPage />} />
                  <Route path="/rosters" element={<TeamRosterPage />} />
                  <Route path="/my-team" element={<MyTeamPage />} />
                  <Route path="/projections" element={<ProjectedResultsPage />} />
                  <Route path="/queue" element={<QueuePage />} />
                  <Route path="/analysis" element={<AnalysisPage />} />
                  <Route path="/export" element={<ExportPage />} />
                </Routes>
              </main>
            </div>
              </BrowserRouter>
            </DraftProvider>
          </QueueProvider>
        </LineupProvider>
      </PlayerProvider>
    </LeagueProvider>
  );
}

export default App;
