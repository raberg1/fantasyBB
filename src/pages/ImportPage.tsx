import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import { parseFanGraphsCSV, mergePlayers, validatePlayers } from '../utils/parsers/csvParser';
import { PlayerType } from '../types';

export function ImportPage() {
  const { config } = useLeague();
  const { setPlayers, recalculateVOR, players } = usePlayer();
  const navigate = useNavigate();

  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState<{
    hitters?: number;
    pitchers?: number;
    errors?: string[];
  }>({});
  const [needsVORRecalc, setNeedsVORRecalc] = useState(false);

  // Recalculate VOR when players are imported
  useEffect(() => {
    if (needsVORRecalc && players.length > 0) {
      console.log('Recalculating VOR for', players.length, 'players');
      recalculateVOR();
      setNeedsVORRecalc(false);
    }
  }, [needsVORRecalc, players.length, recalculateVOR]);

  const handleFileUpload = async (file: File, playerType?: PlayerType) => {
    if (!config) {
      alert('Please set up your league first');
      return [];
    }

    setImporting(true);
    setImportResults((prev) => ({ ...prev, errors: [] }));

    try {
      const result = await parseFanGraphsCSV(file, config.scoringWeights, playerType);

      console.log(`Parsed ${result.players.length} players from ${file.name}`);

      if (result.errors.length > 0) {
        console.warn('Import errors:', result.errors);
        setImportResults((prev) => ({ ...prev, errors: result.errors }));
      }

      if (result.players.length === 0) {
        alert('No players found in CSV. Please check the file format.');
      }

      return result.players;
    } catch (error) {
      console.error('Error parsing CSV:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`Error parsing CSV file: ${errorMessage}\n\nPlease check the format and try again.`);
      setImportResults((prev) => ({
        ...prev,
        errors: [`Parse error: ${errorMessage}`]
      }));
      return [];
    } finally {
      setImporting(false);
    }
  };

  const handleHitterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const hitters = await handleFileUpload(file, PlayerType.HITTER);
    if (hitters && hitters.length > 0) {
      // Merge with existing pitchers if any
      const existingPitchers = players.filter((p) => p.playerType === PlayerType.PITCHER);
      const allPlayers = mergePlayers(hitters, existingPitchers);

      setPlayers(allPlayers);
      setNeedsVORRecalc(true);

      setImportResults((prev) => ({ ...prev, hitters: hitters.length }));
    }
  };

  const handlePitcherUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const pitchers = await handleFileUpload(file, PlayerType.PITCHER);
    if (pitchers && pitchers.length > 0) {
      // Merge with existing hitters if any
      const existingHitters = players.filter((p) => p.playerType === PlayerType.HITTER);
      const allPlayers = mergePlayers(existingHitters, pitchers);

      setPlayers(allPlayers);
      setNeedsVORRecalc(true);

      setImportResults((prev) => ({ ...prev, pitchers: pitchers.length }));
    }
  };

  const handleCombinedUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allPlayers = await handleFileUpload(file);
    if (allPlayers && allPlayers.length > 0) {
      setPlayers(allPlayers);
      setNeedsVORRecalc(true);

      const hitterCount = allPlayers.filter((p) => p.playerType === PlayerType.HITTER).length;
      const pitcherCount = allPlayers.filter((p) => p.playerType === PlayerType.PITCHER).length;

      setImportResults({ hitters: hitterCount, pitchers: pitcherCount });
    }
  };

  if (!config) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card bg-yellow-50 border-yellow-200">
          <p className="text-yellow-800">
            Please complete the league setup first before importing players.
          </p>
          <button onClick={() => navigate('/setup')} className="btn-primary mt-4">
            Go to League Setup
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="card">
        <h2 className="text-2xl font-bold mb-4">Import Player Projections</h2>
        <p className="text-gray-600 mb-6">
          Upload CSV files with player projections from FanGraphs, Steamer, or ATC.
          You can upload hitters and pitchers separately or combined.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
            <h3 className="font-semibold mb-2">Hitters</h3>
            <p className="text-sm text-gray-600 mb-4">Upload hitter projections CSV</p>
            <label className="btn-primary cursor-pointer inline-block">
              Choose File
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleHitterUpload}
                disabled={importing}
              />
            </label>
            {importResults.hitters !== undefined && (
              <p className="mt-3 text-sm text-green-600 font-medium">
                ✓ {importResults.hitters} hitters imported
              </p>
            )}
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
            <h3 className="font-semibold mb-2">Pitchers</h3>
            <p className="text-sm text-gray-600 mb-4">Upload pitcher projections CSV</p>
            <label className="btn-primary cursor-pointer inline-block">
              Choose File
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handlePitcherUpload}
                disabled={importing}
              />
            </label>
            {importResults.pitchers !== undefined && (
              <p className="mt-3 text-sm text-green-600 font-medium">
                ✓ {importResults.pitchers} pitchers imported
              </p>
            )}
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
            <h3 className="font-semibold mb-2">Combined</h3>
            <p className="text-sm text-gray-600 mb-4">Upload combined CSV file</p>
            <label className="btn-primary cursor-pointer inline-block">
              Choose File
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleCombinedUpload}
                disabled={importing}
              />
            </label>
          </div>
        </div>

        {importing && (
          <div className="mt-6 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Importing and calculating projections...</p>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="text-xl font-bold mb-4">
          {players.length > 0 ? 'Player Summary' : 'Status'}
        </h3>

        {players.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-3xl font-bold text-blue-600">{players.length}</div>
                <div className="text-sm text-gray-600">Total Players</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-green-600">
                  {players.filter((p) => p.playerType === PlayerType.HITTER).length}
                </div>
                <div className="text-sm text-gray-600">Hitters</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-purple-600">
                  {players.filter((p) => p.playerType === PlayerType.PITCHER).length}
                </div>
                <div className="text-sm text-gray-600">Pitchers</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-orange-600">
                  {players.filter((p) => p.vor > 0).length}
                </div>
                <div className="text-sm text-gray-600">Positive VOR</div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p className="mb-2">No players imported yet.</p>
            <p className="text-sm">Upload CSV files above to get started.</p>
          </div>
        )}

        {players.length > 0 && (
          <div className="mt-6">
            <h4 className="font-semibold mb-3">Top 10 Players by VOR</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-2">Name</th>
                    <th className="text-left p-2">Team</th>
                    <th className="text-left p-2">Pos</th>
                    <th className="text-right p-2">VOR</th>
                    <th className="text-right p-2">Points</th>
                    <th className="text-right p-2">PPG</th>
                  </tr>
                </thead>
                <tbody>
                  {players
                    .sort((a, b) => b.vor - a.vor)
                    .slice(0, 10)
                    .map((player) => (
                      <tr key={player.id} className="border-b">
                        <td className="p-2 font-medium">{player.name}</td>
                        <td className="p-2 text-gray-600">{player.team}</td>
                        <td className="p-2">
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            {player.positions.join(', ')}
                          </span>
                        </td>
                        <td className="p-2 text-right font-medium">{player.vor.toFixed(1)}</td>
                        <td className="p-2 text-right">{Math.round(player.totalPoints)}</td>
                        <td className="p-2 text-right">{player.pointsPerGame.toFixed(2)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-between items-center">
          <button
            onClick={() => navigate('/setup')}
            className="btn-secondary"
          >
            ← Back to Setup
          </button>
          <button
            onClick={() => navigate('/draft')}
            className="btn-primary"
            disabled={players.length === 0}
          >
            Continue to Draft →
          </button>
        </div>
      </div>

      {importResults.errors && importResults.errors.length > 0 && (
        <div className="card bg-red-50 border-red-200">
          <h3 className="font-semibold text-red-800 mb-2">Import Warnings</h3>
          <ul className="text-sm text-red-700 space-y-1">
            {importResults.errors.slice(0, 10).map((error, i) => (
              <li key={i}>• {error}</li>
            ))}
            {importResults.errors.length > 10 && (
              <li className="font-medium">
                ... and {importResults.errors.length - 10} more warnings
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
