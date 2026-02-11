import { useState, useEffect } from 'react';
import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import { useDraft } from '../context/DraftContext';
import { useQueue } from '../context/QueueContext';
import { getTopPlayersByVOR } from '../utils/calculations/vorCalculator';
import { Player, PlayerPosition, PlayerType } from '../types';
import { PlayerDetailModal } from '../components/draft/PlayerDetailModal';

type SortField = 'vor' | 'points' | 'ppg' | 'adp' | 'G' | 'AB' | 'H' | 'HR' | 'R' | 'RBI' | 'SB' | 'BB' | 'SO' | 'IP' | 'K' | 'W' | 'SV' | 'ERA' | '2B' | '3B' | 'CS';

export function DraftPage() {
  const { config, teams } = useLeague();
  const { players, draftPlayer: draftPlayerInContext, getAvailablePlayers } = usePlayer();
  const { draftState, currentPick, draftPlayer: draftInDraft, undoLastPick, initializeDraft, progress, reset } = useDraft();
  const { addToQueue, queue } = useQueue();

  const [selectedPosition, setSelectedPosition] = useState<string>('ALL');
  const [selectedPlayerType, setSelectedPlayerType] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('vor');
  const [showDetailedStats, setShowDetailedStats] = useState(false);
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [selectedPlayerForDetail, setSelectedPlayerForDetail] = useState<Player | null>(null);

  // Calculate and sort available players whenever dependencies change
  useEffect(() => {
    const filteredPlayers = getAvailablePlayers()
      .filter((p) => {
        // Player type filter (Hitters / Pitchers)
        if (selectedPlayerType === 'HITTER' && p.playerType !== PlayerType.HITTER) return false;
        if (selectedPlayerType === 'PITCHER' && p.playerType !== PlayerType.PITCHER) return false;

        // Position filter
        if (selectedPosition !== 'ALL') {
          const hasPosition = p.positions.some(pos => pos === selectedPosition);
          if (!hasPosition) return false;
        }

        // Search filter
        if (searchTerm && !p.name.toLowerCase().includes(searchTerm.toLowerCase())) {
          return false;
        }
        return true;
      });

    // Create a fresh copy and sort it
    const sorted = [...filteredPlayers].sort((a, b) => {
      const aVal = getSortValue(a, sortBy);
      const bVal = getSortValue(b, sortBy);
      // For ADP, lower is better (sort ascending), for everything else sort descending
      return sortBy === 'adp' ? aVal - bVal : bVal - aVal;
    });

    setAvailablePlayers(sorted);
  }, [players, selectedPlayerType, selectedPosition, searchTerm, sortBy]);

  useEffect(() => {
    if (config && teams.length > 0 && !draftState) {
      initializeDraft(
        config.id,
        config.teamCount,
        config.roundCount,
        teams.map((t) => t.id),
        config,
        teams,
        players
      );
    }
  }, [config, teams, draftState, players]);

  if (!config || teams.length === 0) {
    return (
      <div className="card">
        <p className="text-gray-600">Please complete league setup and import players first.</p>
      </div>
    );
  }

  if (players.length === 0) {
    return (
      <div className="card">
        <p className="text-gray-600">Please import player projections first.</p>
      </div>
    );
  }

  const handleDraft = (playerId: string) => {
    if (!currentPick) return;

    draftInDraft(playerId);
    draftPlayerInContext(playerId, currentPick.teamId, currentPick.round, currentPick.pick);
  };

  const handleAddToQueue = (playerId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const isInQueue = queue.some(q => q.playerId === playerId);
    if (!isInQueue) {
      addToQueue(playerId);
    }
  };

  const isInQueue = (playerId: string) => queue.some(q => q.playerId === playerId);

  const getSortValue = (player: Player, field: SortField): number => {
    switch (field) {
      case 'vor': return player.vor || 0;
      case 'points': return player.totalPoints;
      case 'ppg': return player.pointsPerGame;
      case 'adp': return player.adp || 999;
      case 'G': return player.hittingStats?.G || player.pitchingStats?.G || 0;
      case 'AB': return player.hittingStats?.AB || 0;
      case 'H': return player.hittingStats?.H || player.pitchingStats?.H || 0;
      case '2B': return player.hittingStats?.['2B'] || 0;
      case '3B': return player.hittingStats?.['3B'] || 0;
      case 'HR': return player.hittingStats?.HR || 0;
      case 'R': return player.hittingStats?.R || 0;
      case 'RBI': return player.hittingStats?.RBI || 0;
      case 'SB': return player.hittingStats?.SB || 0;
      case 'CS': return player.hittingStats?.CS || 0;
      case 'BB': return player.hittingStats?.BB || player.pitchingStats?.BB || 0;
      case 'SO': return player.hittingStats?.SO || 0;
      case 'IP': return player.pitchingStats?.IP || 0;
      case 'K': return player.pitchingStats?.K || 0;
      case 'W': return player.pitchingStats?.W || 0;
      case 'SV': return player.pitchingStats?.SV || 0;
      case 'ERA': {
        const er = player.pitchingStats?.ER || 0;
        const ip = player.pitchingStats?.IP || 1;
        return (er * 9) / ip;
      }
      default: return 0;
    }
  };

  // Top 10 should always show best available by VOR, regardless of filters
  const topPlayers = getTopPlayersByVOR(getAvailablePlayers(), 10);
  const currentTeam = currentPick ? teams.find((t) => t.id === currentPick.teamId) : null;

  // Debug: Count players by position
  const positionCounts: Record<string, number> = {};
  const allAvailablePlayers = getAvailablePlayers();
  allAvailablePlayers.forEach(player => {
    player.positions.forEach(pos => {
      positionCounts[pos] = (positionCounts[pos] || 0) + 1;
    });
  });
  console.log('Position distribution:', positionCounts);
  console.log('Sample player positions:', allAvailablePlayers.slice(0, 5).map(p => ({ name: p.name, positions: p.positions })));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold">Draft Board</h2>
              {currentPick && (
                <p className="text-gray-600 mt-1">
                  Round {currentPick.round}, Pick {currentPick.pickInRound} •{' '}
                  {currentTeam?.name || 'Unknown Team'}
                </p>
              )}
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">Progress</div>
              <div className="text-2xl font-bold text-blue-600">{Math.round(progress)}%</div>
            </div>
          </div>

          <div className="flex gap-2 mb-4">
            {draftState && draftState.history.length > 0 && (
              <button onClick={undoLastPick} className="btn-secondary">
                ↶ Undo Last Pick
              </button>
            )}
            {draftState && (
              <button
                onClick={() => {
                  if (window.confirm('Reset the entire draft? This will clear all picks and re-initialize with current keepers. This cannot be undone.')) {
                    reset();
                    // Re-initialize with current data
                    initializeDraft(
                      config.id,
                      config.teamCount,
                      config.roundCount,
                      teams.map((t) => t.id),
                      config,
                      teams,
                      players
                    );
                  }
                }}
                className="btn-secondary"
              >
                ⟲ Reset Draft
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex gap-4 mb-4 flex-wrap">
            <input
              type="text"
              placeholder="Search players..."
              className="input-field flex-1 min-w-[200px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              className="input-field min-w-[120px]"
              value={selectedPlayerType}
              onChange={(e) => {
                setSelectedPlayerType(e.target.value);
                setSelectedPosition('ALL'); // Reset position when changing type
              }}
            >
              <option value="ALL">All Players</option>
              <option value="HITTER">Hitters</option>
              <option value="PITCHER">Pitchers</option>
            </select>
            <select
              className="input-field min-w-[120px]"
              value={selectedPosition}
              onChange={(e) => setSelectedPosition(e.target.value)}
            >
              <option value="ALL">All Positions</option>
              {selectedPlayerType !== 'PITCHER' && (
                <>
                  <option value="C">C</option>
                  <option value="1B">1B</option>
                  <option value="2B">2B</option>
                  <option value="3B">3B</option>
                  <option value="SS">SS</option>
                  <option value="OF">OF</option>
                  <option value="DH">DH</option>
                  <option value="INF">INF</option>
                </>
              )}
              {selectedPlayerType !== 'HITTER' && (
                <>
                  <option value="SP">SP</option>
                  <option value="RP">RP</option>
                </>
              )}
            </select>
            <button
              onClick={() => setShowDetailedStats(!showDetailedStats)}
              className="btn-secondary whitespace-nowrap"
            >
              {showDetailedStats ? 'Simple View' : 'Detailed Stats'}
            </button>
          </div>

          <div className="text-xs text-gray-500 mb-2 flex justify-between items-center">
            <span>Showing {availablePlayers.length} players</span>
            <details className="text-xs">
              <summary className="cursor-pointer text-blue-600 hover:underline">Debug: Position Distribution</summary>
              <div className="mt-2 p-2 bg-gray-100 rounded text-left">
                {Object.entries(positionCounts)
                  .sort(([,a], [,b]) => b - a)
                  .map(([pos, count]) => (
                    <div key={pos}>
                      <span className="font-mono">{pos}</span>: {count} players
                    </div>
                  ))}
              </div>
            </details>
          </div>

          {!showDetailedStats ? (
            <>
              <div className="mb-3">
                <div className="text-xs text-gray-600 mb-2">Sort by:</div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSortBy('vor')}
                    className={`px-3 py-1 rounded text-sm font-medium ${sortBy === 'vor' ? 'bg-blue-600 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}
                  >
                    VOR {sortBy === 'vor' && '✓'}
                  </button>
                  <button
                    onClick={() => setSortBy('points')}
                    className={`px-3 py-1 rounded text-sm font-medium ${sortBy === 'points' ? 'bg-blue-600 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}
                  >
                    Points {sortBy === 'points' && '✓'}
                  </button>
                  <button
                    onClick={() => setSortBy('ppg')}
                    className={`px-3 py-1 rounded text-sm font-medium ${sortBy === 'ppg' ? 'bg-blue-600 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}
                  >
                    PPG {sortBy === 'ppg' && '✓'}
                  </button>
                  <button
                    onClick={() => setSortBy('adp')}
                    className={`px-3 py-1 rounded text-sm font-medium ${sortBy === 'adp' ? 'bg-blue-600 text-white' : 'bg-gray-200 hover:bg-gray-300'}`}
                  >
                    ADP {sortBy === 'adp' && '✓'}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto" key={`table-wrapper-${sortBy}`}>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left py-2 px-2">Rank</th>
                      <th className="text-left py-2 px-2">Name</th>
                      <th className="text-left py-2 px-2">Team</th>
                      <th className="text-left py-2 px-2">Pos</th>
                      <th className="text-right py-2 px-2">VOR</th>
                      <th className="text-right py-2 px-2">Points</th>
                      <th className="text-right py-2 px-2">PPG</th>
                      <th className="text-right py-2 px-2">ADP</th>
                      <th className="text-right py-2 px-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {availablePlayers.slice(0, 100).map((player, index) => (
                      <tr
                        key={`${sortBy}-${index}-${player.id}`}
                        className="border-b hover:bg-blue-50 transition-colors"
                      >
                        <td className="py-2 px-2 text-gray-500">{index + 1}</td>
                        <td className="py-2 px-2 font-medium">
                          <button
                            onClick={() => setSelectedPlayerForDetail(player)}
                            className="text-blue-600 hover:text-blue-800 hover:underline text-left"
                          >
                            {player.name}
                          </button>
                        </td>
                        <td className="py-2 px-2 text-gray-600">{player.team}</td>
                        <td className="py-2 px-2">
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            {player.positions.join(', ')}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-medium text-blue-600">{player.vor.toFixed(1)}</td>
                        <td className="py-2 px-2 text-right">{Math.round(player.totalPoints)}</td>
                        <td className="py-2 px-2 text-right">{player.pointsPerGame.toFixed(2)}</td>
                        <td className="py-2 px-2 text-right text-gray-600">
                          {player.adp ? player.adp.toFixed(0) : '-'}
                        </td>
                        <td className="py-2 px-2 text-right">
                          <div className="flex gap-1 justify-end">
                            <button
                              className={`text-xs py-1 px-2 rounded ${
                                isInQueue(player.id)
                                  ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                  : 'bg-yellow-500 text-white hover:bg-yellow-600'
                              }`}
                              onClick={(e) => handleAddToQueue(player.id, e)}
                              disabled={isInQueue(player.id)}
                              title={isInQueue(player.id) ? 'Already in queue' : 'Add to queue'}
                            >
                              {isInQueue(player.id) ? '✓' : '+'}
                            </button>
                            <button className="text-xs btn-primary py-1 px-2" onClick={(e) => {
                              e.stopPropagation();
                              handleDraft(player.id);
                            }}>
                              Draft
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <>
              {/* Hitter Detailed Stats */}
              {(selectedPlayerType === 'ALL' || selectedPlayerType === 'HITTER') && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-2 text-green-700">Hitters</h3>
                  <div className="overflow-x-auto">
                    <div className="text-xs mb-2 text-gray-600">Click column headers to sort</div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left py-2 px-1 sticky left-0 bg-gray-50 z-10"></th>
                          <th className="text-left py-2 px-1 sticky left-0 bg-gray-50 z-10">Name</th>
                          <th className="text-left py-2 px-1">Tm</th>
                          <th className="text-left py-2 px-1">Pos</th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('vor')}>
                            VOR {sortBy === 'vor' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('points')}>
                            Pts {sortBy === 'points' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('G')}>
                            G {sortBy === 'G' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('ppg')}>
                            P/PG {sortBy === 'ppg' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('AB')}>
                            AB {sortBy === 'AB' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('H')}>
                            H {sortBy === 'H' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('2B')}>
                            2B {sortBy === '2B' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('3B')}>
                            3B {sortBy === '3B' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('HR')}>
                            HR {sortBy === 'HR' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('R')}>
                            R {sortBy === 'R' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('RBI')}>
                            RBI {sortBy === 'RBI' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('SB')}>
                            SB {sortBy === 'SB' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('CS')}>
                            CS {sortBy === 'CS' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('BB')}>
                            BB {sortBy === 'BB' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('SO')}>
                            SO {sortBy === 'SO' && '↓'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {availablePlayers
                          .filter(p => p.playerType === PlayerType.HITTER)
                          .sort((a, b) => {
                            const aVal = getSortValue(a, sortBy);
                            const bVal = getSortValue(b, sortBy);
                            return sortBy === 'adp' ? aVal - bVal : bVal - aVal;
                          })
                          .slice(0, 100)
                          .map((player, index) => (
                            <tr
                              key={`hitter-${sortBy}-${index}-${player.id}`}
                              className="border-b hover:bg-blue-50 transition-colors"
                            >
                              <td className="py-2 px-1 text-left sticky left-0 bg-white hover:bg-blue-50 z-10">
                                <div className="flex gap-1">
                                  <button
                                    className={`text-xs py-1 px-1 rounded ${
                                      isInQueue(player.id)
                                        ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                        : 'bg-yellow-500 text-white hover:bg-yellow-600'
                                    }`}
                                    onClick={(e) => handleAddToQueue(player.id, e)}
                                    disabled={isInQueue(player.id)}
                                    title={isInQueue(player.id) ? 'In queue' : 'Add to queue'}
                                  >
                                    {isInQueue(player.id) ? '✓' : '+'}
                                  </button>
                                  <button className="text-xs btn-primary py-1 px-2 whitespace-nowrap" onClick={(e) => {
                                    e.stopPropagation();
                                    handleDraft(player.id);
                                  }}>
                                    Draft
                                  </button>
                                </div>
                              </td>
                              <td className="py-2 px-1 font-medium cursor-pointer hover:text-blue-600" onClick={() => handleDraft(player.id)}>{player.name}</td>
                              <td className="py-2 px-1 text-gray-600">{player.team}</td>
                              <td className="py-2 px-1">
                                <span className="text-xs bg-blue-100 text-blue-700 px-1 py-0.5 rounded">
                                  {player.positions.join(',')}
                                </span>
                              </td>
                              <td className="py-2 px-1 text-right font-semibold text-blue-600">{player.vor.toFixed(1)}</td>
                              <td className="py-2 px-1 text-right font-semibold">{player.totalPoints.toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.G || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right font-semibold text-green-600">{player.pointsPerGame.toFixed(2)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.AB || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.H || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.['2B'] || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.['3B'] || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.HR || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.R || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.RBI || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.SB || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.CS || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.BB || 0).toFixed(1)}</td>
                              <td className="py-2 px-1 text-right">{(player.hittingStats?.SO || 0).toFixed(1)}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Pitcher Detailed Stats */}
              {(selectedPlayerType === 'ALL' || selectedPlayerType === 'PITCHER') && (
                <div>
                  <h3 className="font-semibold mb-2 text-purple-700">Pitchers</h3>
                  <div className="overflow-x-auto">
                    <div className="text-xs mb-2 text-gray-600">Click column headers to sort</div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b bg-gray-50">
                          <th className="text-left py-2 px-1 sticky left-0 bg-gray-50 z-10"></th>
                          <th className="text-left py-2 px-1 sticky left-0 bg-gray-50 z-10">Name</th>
                          <th className="text-left py-2 px-1">Tm</th>
                          <th className="text-left py-2 px-1">Pos</th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('vor')}>
                            VOR {sortBy === 'vor' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('points')}>
                            Pts {sortBy === 'points' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('G')}>
                            G {sortBy === 'G' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('ppg')}>
                            P/PG {sortBy === 'ppg' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('IP')}>
                            IP {sortBy === 'IP' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('K')}>
                            K {sortBy === 'K' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('W')}>
                            W {sortBy === 'W' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('SV')}>
                            SV {sortBy === 'SV' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('ERA')}>
                            ERA {sortBy === 'ERA' && '↑'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('H')}>
                            H {sortBy === 'H' && '↓'}
                          </th>
                          <th className="text-right py-2 px-1 cursor-pointer hover:bg-gray-200" onClick={() => setSortBy('BB')}>
                            BB {sortBy === 'BB' && '↓'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {availablePlayers
                          .filter(p => p.playerType === PlayerType.PITCHER)
                          .sort((a, b) => {
                            const aVal = getSortValue(a, sortBy);
                            const bVal = getSortValue(b, sortBy);
                            // ERA is lower-is-better like ADP
                            if (sortBy === 'ERA' || sortBy === 'adp') {
                              return aVal - bVal;
                            }
                            return bVal - aVal;
                          })
                          .slice(0, 100)
                          .map((player, index) => {
                            const era = player.pitchingStats ? (player.pitchingStats.ER * 9) / player.pitchingStats.IP : 0;
                            return (
                              <tr
                                key={`pitcher-${sortBy}-${index}-${player.id}`}
                                className="border-b hover:bg-blue-50 transition-colors"
                              >
                                <td className="py-2 px-1 text-left sticky left-0 bg-white hover:bg-blue-50 z-10">
                                  <div className="flex gap-1">
                                    <button
                                      className={`text-xs py-1 px-1 rounded ${
                                        isInQueue(player.id)
                                          ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                          : 'bg-yellow-500 text-white hover:bg-yellow-600'
                                      }`}
                                      onClick={(e) => handleAddToQueue(player.id, e)}
                                      disabled={isInQueue(player.id)}
                                      title={isInQueue(player.id) ? 'In queue' : 'Add to queue'}
                                    >
                                      {isInQueue(player.id) ? '✓' : '+'}
                                    </button>
                                    <button className="text-xs btn-primary py-1 px-2 whitespace-nowrap" onClick={(e) => {
                                      e.stopPropagation();
                                      handleDraft(player.id);
                                    }}>
                                      Draft
                                    </button>
                                  </div>
                                </td>
                                <td className="py-2 px-1 font-medium cursor-pointer hover:text-blue-600" onClick={() => handleDraft(player.id)}>{player.name}</td>
                                <td className="py-2 px-1 text-gray-600">{player.team}</td>
                                <td className="py-2 px-1">
                                  <span className="text-xs bg-purple-100 text-purple-700 px-1 py-0.5 rounded">
                                    {player.positions.join(',')}
                                  </span>
                                </td>
                                <td className="py-2 px-1 text-right font-semibold text-blue-600">{player.vor.toFixed(1)}</td>
                                <td className="py-2 px-1 text-right font-semibold">{player.totalPoints.toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.G || 0).toFixed(1)}</td>
                                <td className="py-2 px-1 text-right font-semibold text-green-600">{player.pointsPerGame.toFixed(2)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.IP || 0).toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.K || 0).toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.W || 0).toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.SV || 0).toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{era.toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.H || 0).toFixed(1)}</td>
                                <td className="py-2 px-1 text-right">{(player.pitchingStats?.BB || 0).toFixed(1)}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="card">
          <h3 className="font-bold mb-3">Top 10 Available (VOR)</h3>
          <div className="space-y-2">
            {topPlayers.map((player, index) => (
              <div
                key={player.id}
                className="p-2 bg-gray-50 rounded hover:bg-blue-50 cursor-pointer transition-colors"
                onClick={() => handleDraft(player.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="font-medium text-sm">{player.name}</div>
                    <div className="text-xs text-gray-600">
                      {player.team} • {player.positions.join(', ')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-blue-600">{player.vor.toFixed(0)}</div>
                    <div className="text-xs text-gray-500">VOR</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="font-bold mb-3">Recent Picks</h3>
          <div className="space-y-2">
            {draftState?.history.slice(-5).reverse().map((action, index) => {
              const player = players.find((p) => p.id === action.playerId);
              const team = teams.find((t) => t.id === action.teamId);
              return (
                <div key={index} className="text-sm p-2 bg-gray-50 rounded">
                  <div className="font-medium">{player?.name || 'Unknown'}</div>
                  <div className="text-xs text-gray-600">
                    Pick {action.pick} • {team?.name || 'Unknown Team'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Player Detail Modal */}
      {selectedPlayerForDetail && (
        <PlayerDetailModal
          player={selectedPlayerForDetail}
          onClose={() => setSelectedPlayerForDetail(null)}
          onDraft={() => handleDraft(selectedPlayerForDetail.id)}
        />
      )}
    </div>
  );
}
