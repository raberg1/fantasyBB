import { usePlayer } from '../context/PlayerContext';
import { useLeague } from '../context/LeagueContext';
import { PlayerType } from '../types';

export function AnalysisPage() {
  const { players } = usePlayer();
  const { config } = useLeague();

  if (!config || players.length === 0) {
    return (
      <div className="card">
        <p className="text-gray-600">
          Please complete league setup and import players to view analysis.
        </p>
      </div>
    );
  }

  const availablePlayers = players.filter((p) => !p.isDrafted);
  const draftedPlayers = players.filter((p) => p.isDrafted);

  // Value gaps: players with high VOR rank vs low ADP
  const valueGaps = availablePlayers
    .filter((p) => p.adp && p.vor > 50)
    .map((p) => ({
      player: p,
      gap: (p.vorRank || 0) - (p.adp || 0),
    }))
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 20);

  // Efficiency sleepers: high PPG, lower total points
  const efficiencySleepers = availablePlayers
    .filter((p) => p.pointsPerGame > 0.5 && p.totalPoints < 500)
    .sort((a, b) => b.pointsPerGame - a.pointsPerGame)
    .slice(0, 20);

  // Top starting pitchers
  const topSP = availablePlayers
    .filter((p) => p.playerType === PlayerType.PITCHER && p.positions.includes('SP' as any))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, 10);

  // Top closers
  const topClosers = availablePlayers
    .filter((p) => p.playerType === PlayerType.PITCHER && p.pitchingStats && p.pitchingStats.SV > 10)
    .sort((a, b) => (b.pitchingStats?.SV || 0) - (a.pitchingStats?.SV || 0))
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="font-bold mb-2">Available Players</h3>
          <div className="text-3xl font-bold text-blue-600">{availablePlayers.length}</div>
        </div>
        <div className="card">
          <h3 className="font-bold mb-2">Drafted Players</h3>
          <div className="text-3xl font-bold text-green-600">{draftedPlayers.length}</div>
        </div>
        <div className="card">
          <h3 className="font-bold mb-2">Avg VOR (Available)</h3>
          <div className="text-3xl font-bold text-purple-600">
            {(availablePlayers.reduce((sum, p) => sum + p.vor, 0) / availablePlayers.length).toFixed(1)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-4">Value Gaps (VOR vs ADP)</h2>
          <p className="text-sm text-gray-600 mb-4">
            Players undervalued by standard ADP compared to your league's scoring
          </p>
          <div className="space-y-2">
            {valueGaps.map((item) => (
              <div key={item.player.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div>
                  <div className="font-medium text-sm">{item.player.name}</div>
                  <div className="text-xs text-gray-600">
                    {item.player.team} • {item.player.positions.join(', ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-green-600">
                    +{Math.abs(Math.round(item.gap))}
                  </div>
                  <div className="text-xs text-gray-500">ADP: {item.player.adp?.toFixed(0)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-4">Efficiency Sleepers</h2>
          <p className="text-sm text-gray-600 mb-4">
            High points per game but limited playing time
          </p>
          <div className="space-y-2">
            {efficiencySleepers.map((player) => (
              <div key={player.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div>
                  <div className="font-medium text-sm">{player.name}</div>
                  <div className="text-xs text-gray-600">
                    {player.team} • {player.positions.join(', ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-blue-600">
                    {player.pointsPerGame.toFixed(2)} PPG
                  </div>
                  <div className="text-xs text-gray-500">
                    {Math.round(player.totalPoints)} pts
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-4">Top Starting Pitchers</h2>
          <p className="text-sm text-gray-600 mb-4">
            Highest projected points (IP×3 + W×10 makes SPs very valuable)
          </p>
          <div className="space-y-2">
            {topSP.map((player) => (
              <div key={player.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div>
                  <div className="font-medium text-sm">{player.name}</div>
                  <div className="text-xs text-gray-600">
                    {player.team} • {player.pitchingStats?.IP.toFixed(1)} IP •{' '}
                    {player.pitchingStats?.W.toFixed(0)} W
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-purple-600">
                    {Math.round(player.totalPoints)} pts
                  </div>
                  <div className="text-xs text-gray-500">VOR: {player.vor.toFixed(0)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-4">Top Closers</h2>
          <p className="text-sm text-gray-600 mb-4">
            Best save opportunities (SV×10 makes elite closers premium)
          </p>
          <div className="space-y-2">
            {topClosers.map((player) => (
              <div key={player.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div>
                  <div className="font-medium text-sm">{player.name}</div>
                  <div className="text-xs text-gray-600">
                    {player.team} • {player.pitchingStats?.SV.toFixed(0)} SV •{' '}
                    {player.pitchingStats?.BS.toFixed(0)} BS
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-orange-600">
                    {Math.round(player.totalPoints)} pts
                  </div>
                  <div className="text-xs text-gray-500">VOR: {player.vor.toFixed(0)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
