import { useMemo } from 'react';
import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import { useLineup } from '../context/LineupContext';
import { PlayerType } from '../types';

export function ProjectedResultsPage() {
  const { teams, config } = useLeague();
  const { players } = usePlayer();
  const { calculateTotals, getBench } = useLineup();

  const standings = useMemo(() => {
    return teams
      .map(team => {
        const totals = calculateTotals(team.id, players);
        const benchPlayers = getBench(team.id, players);

        // Calculate full season projection using bench to fill remaining games
        const maxHittingGames = 1620;
        const maxStarterGames = 162;
        const maxRelieverApps = 140;

        let fullSeasonPoints = totals.totalPoints;
        let remainingHittingGames = maxHittingGames - totals.hittingGames;
        let remainingStarterGames = maxStarterGames - totals.starterGames;
        let remainingRelieverApps = maxRelieverApps - totals.relieverAppearances;

        // Sort bench by points per game
        const benchHitters = benchPlayers
          .filter(p => p.playerType === PlayerType.HITTER)
          .sort((a, b) => b.pointsPerGame - a.pointsPerGame);

        const benchSPs = benchPlayers
          .filter(p => p.positions.includes('SP'))
          .sort((a, b) => b.pointsPerGame - a.pointsPerGame);

        const benchRPs = benchPlayers
          .filter(p => p.positions.includes('RP'))
          .sort((a, b) => b.pointsPerGame - a.pointsPerGame);

        // Fill remaining hitting games with best bench hitters
        for (const hitter of benchHitters) {
          if (remainingHittingGames <= 0) break;
          const gamesCanUse = Math.min(hitter.hittingStats?.G || 0, remainingHittingGames);
          fullSeasonPoints += gamesCanUse * hitter.pointsPerGame;
          remainingHittingGames -= gamesCanUse;
        }

        // Fill remaining starter games with best bench SPs
        for (const sp of benchSPs) {
          if (remainingStarterGames <= 0) break;
          const gamesCanUse = Math.min(sp.pitchingStats?.GS || 0, remainingStarterGames);
          fullSeasonPoints += gamesCanUse * sp.pointsPerGame;
          remainingStarterGames -= gamesCanUse;
        }

        // Fill remaining reliever apps with best bench RPs
        for (const rp of benchRPs) {
          if (remainingRelieverApps <= 0) break;
          const gs = rp.pitchingStats?.GS || 0;
          const g = rp.pitchingStats?.G || 0;
          const appsAvailable = g - gs;
          const appsCanUse = Math.min(appsAvailable, remainingRelieverApps);
          fullSeasonPoints += appsCanUse * rp.pointsPerGame;
          remainingRelieverApps -= appsCanUse;
        }

        return {
          team,
          totals,
          fullSeasonPoints,
        };
      })
      .sort((a, b) => b.fullSeasonPoints - a.fullSeasonPoints);
  }, [teams, players, calculateTotals, getBench]);

  if (!config || teams.length === 0) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Please complete league setup first.</p>
        </div>
      </div>
    );
  }

  const leader = standings[0];

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Projected Results</h1>
        <p className="text-gray-600">
          Team standings and season limits based on active lineups
        </p>
      </div>

      {/* Standings Table */}
      <div className="card">
        <h2 className="text-2xl font-bold mb-4">Full Season Projection</h2>
        <p className="text-sm text-gray-600 mb-4">
          Projected points using active lineup + bench players filling remaining game slots (up to 1,620 hitting games, 162 GS, 140 RP appearances)
        </p>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b-2">
              <tr>
                <th className="text-left py-3 px-4">Rank</th>
                <th className="text-left py-3 px-4">Team</th>
                <th className="text-left py-3 px-4">Owner</th>
                <th className="text-right py-3 px-4">Active Lineup</th>
                <th className="text-right py-3 px-4">Full Season</th>
                <th className="text-right py-3 px-4">Points Behind</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((standing, index) => {
                const pointsBehind = leader.fullSeasonPoints - standing.fullSeasonPoints;
                const isMyTeam = standing.team.id === config.myTeamId;

                return (
                  <tr
                    key={standing.team.id}
                    className={`border-b hover:bg-gray-50 ${
                      isMyTeam ? 'bg-blue-50 font-medium' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span className={`text-lg font-bold ${index === 0 ? 'text-yellow-500' : ''}`}>
                        #{index + 1}
                        {index === 0 && ' 👑'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium">{standing.team.name}</td>
                    <td className="py-3 px-4 text-gray-600">{standing.team.owner || '-'}</td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {standing.totals.totalPoints.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-lg font-bold text-blue-600">
                        {standing.fullSeasonPoints.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {index === 0 ? '-' : pointsBehind.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-2">Highest Full Season Projection</h3>
          <div className="text-3xl font-bold text-blue-600">
            {leader.fullSeasonPoints.toFixed(1)}
          </div>
          <div className="text-sm text-gray-600 mt-1">{leader.team.name}</div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-2">Average Full Season</h3>
          <div className="text-3xl font-bold text-green-600">
            {(standings.reduce((sum, s) => sum + s.fullSeasonPoints, 0) / standings.length).toFixed(1)}
          </div>
          <div className="text-sm text-gray-600 mt-1">Across all teams</div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-2">Point Spread</h3>
          <div className="text-3xl font-bold text-purple-600">
            {(standings[0].fullSeasonPoints - standings[standings.length - 1].fullSeasonPoints).toFixed(1)}
          </div>
          <div className="text-sm text-gray-600 mt-1">1st to Last</div>
        </div>
      </div>

      {/* Explanation */}
      <div className="card bg-blue-50 border-2 border-blue-200">
        <h3 className="font-semibold mb-2 text-blue-900">How Full Season Projection Works</h3>
        <div className="text-sm text-blue-800 space-y-2">
          <p>
            <strong>Active Lineup:</strong> Points from your starting lineup (17 active positions)
          </p>
          <p>
            <strong>Full Season:</strong> Active lineup points + additional points from bench players filling remaining game slots
          </p>
          <p className="text-xs mt-2 text-blue-700">
            The calculator uses your bench players' points-per-game to project additional value from unused game slots (up to league limits: 1,620 hitting games, 162 GS, 140 RP appearances).
            Best bench players by PPG are prioritized first.
          </p>
        </div>
      </div>
    </div>
  );
}
