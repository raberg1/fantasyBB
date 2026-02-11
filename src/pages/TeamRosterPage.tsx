import { useState } from 'react';
import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import { useLineup } from '../context/LineupContext';
import { LineupPosition } from '../types/lineup';
import { isPositionEligible } from '../utils/helpers/lineupHelpers';

export function TeamRosterPage() {
  const { teams, config } = useLeague();
  const { players } = usePlayer();
  const { getLineup, assignPlayer, removePlayer, autoAssign, calculateTotals, getBench } = useLineup();

  const [selectedTeamId, setSelectedTeamId] = useState(teams[0]?.id || '');
  const [showPositionModal, setShowPositionModal] = useState<{
    playerId: string;
    currentPosition?: LineupPosition;
  } | null>(null);

  if (!config || teams.length === 0) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Please complete league setup first.</p>
        </div>
      </div>
    );
  }

  const selectedTeam = teams.find(t => t.id === selectedTeamId);
  if (!selectedTeam) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Team not found.</p>
        </div>
      </div>
    );
  }

  const lineup = getLineup(selectedTeamId);
  const totals = calculateTotals(selectedTeamId, players);
  const benchPlayers = getBench(selectedTeamId, players);

  // Define lineup slot positions in display order
  const infield: LineupPosition[] = ['C', '1B', '2B', '3B', 'SS'];
  const outfield: LineupPosition[] = ['OF1', 'OF2', 'OF3', 'OF4'];
  const utility: LineupPosition[] = ['UTIL'];
  const starters: LineupPosition[] = ['SP1', 'SP2', 'SP3', 'SP4', 'SP5'];
  const relievers: LineupPosition[] = ['RP1', 'RP2'];

  const getPlayerInSlot = (position: LineupPosition) => {
    const slot = lineup.slots.find(s => s.position === position);
    if (!slot?.playerId) return null;
    return players.find(p => p.id === slot.playerId);
  };

  const handlePlayerClick = (playerId: string, currentPosition?: LineupPosition) => {
    setShowPositionModal({ playerId, currentPosition });
  };

  const handleAssignPosition = (position: LineupPosition) => {
    if (!showPositionModal) return;

    if (position === 'BENCH') {
      removePlayer(selectedTeamId, showPositionModal.playerId);
    } else {
      assignPlayer(selectedTeamId, showPositionModal.playerId, position);
    }

    setShowPositionModal(null);
  };

  const renderSlot = (position: LineupPosition) => {
    const player = getPlayerInSlot(position);
    const displayPosition = position.replace(/\d+$/, ''); // Remove numbers for display

    return (
      <div
        key={position}
        className={`p-3 border-2 rounded cursor-pointer transition-colors ${
          player
            ? 'bg-blue-50 border-blue-300 hover:border-blue-400'
            : 'bg-gray-50 border-gray-300 hover:border-gray-400 border-dashed'
        }`}
        onClick={() => player && handlePlayerClick(player.id, position)}
      >
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="text-xs font-semibold text-gray-600 mb-1">{displayPosition}</div>
            {player ? (
              <>
                <div className="font-medium text-sm">{player.name}</div>
                <div className="text-xs text-gray-600">
                  {player.team} • {player.positions.join('/')}
                </div>
              </>
            ) : (
              <div className="text-sm text-gray-400 italic">Empty</div>
            )}
          </div>
          {player && (
            <div className="text-right ml-2">
              <div className="text-xs text-gray-600">Pts</div>
              <div className="font-bold text-sm">{player.totalPoints.toFixed(0)}</div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const selectedPlayer = showPositionModal
    ? players.find(p => p.id === showPositionModal.playerId)
    : null;

  const eligiblePositions: LineupPosition[] = selectedPlayer
    ? (['C', '1B', '2B', '3B', 'SS', 'OF1', 'OF2', 'OF3', 'OF4', 'UTIL', 'SP1', 'SP2', 'SP3', 'SP4', 'SP5', 'RP1', 'RP2'] as LineupPosition[])
        .filter(pos => isPositionEligible(selectedPlayer, pos))
    : [];

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold mb-2">Team Rosters</h1>
          <p className="text-gray-600">Manage lineup slots for each team</p>
        </div>
      </div>

      {/* Team Selector */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Select Team</label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full border rounded px-3 py-2"
            >
              {teams.map(team => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => autoAssign(selectedTeamId, players)}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              ⚡ Auto-Assign Optimal Lineup
            </button>
          </div>
        </div>
      </div>

      {/* Team Summary */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Team Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-gray-600">Projected Points</div>
            <div className="text-2xl font-bold text-blue-600">{totals.totalPoints.toFixed(1)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Hitting Games</div>
            <div className="text-2xl font-bold">{totals.hittingGames.toFixed(0)}</div>
            <div className="text-xs text-gray-500">Max: 1,620</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Starter Games (GS)</div>
            <div className="text-2xl font-bold">{totals.starterGames.toFixed(0)}</div>
            <div className="text-xs text-gray-500">Max: 162</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Reliever Apps (G-GS)</div>
            <div className="text-2xl font-bold">{totals.relieverAppearances.toFixed(0)}</div>
            <div className="text-xs text-gray-500">Max: 140</div>
          </div>
        </div>
      </div>

      {/* Lineup Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hitters */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-xl font-bold mb-4 text-green-700">Hitters</h2>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Infield</h3>
                <div className="grid grid-cols-2 gap-2">
                  {infield.map(pos => renderSlot(pos))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Outfield</h3>
                <div className="grid grid-cols-2 gap-2">
                  {outfield.map(pos => renderSlot(pos))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Utility</h3>
                <div className="grid grid-cols-1 gap-2">
                  {utility.map(pos => renderSlot(pos))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pitchers */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-xl font-bold mb-4 text-purple-700">Pitchers</h2>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Starting Pitchers</h3>
                <div className="grid grid-cols-1 gap-2">
                  {starters.map(pos => renderSlot(pos))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Relief Pitchers</h3>
                <div className="grid grid-cols-1 gap-2">
                  {relievers.map(pos => renderSlot(pos))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bench */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Bench</h2>
        {benchPlayers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {benchPlayers.map(player => (
              <div
                key={player.id}
                className="p-3 border rounded cursor-pointer hover:bg-gray-50"
                onClick={() => handlePlayerClick(player.id)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">{player.name}</div>
                    <div className="text-sm text-gray-600">
                      {player.team} • {player.positions.join('/')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-600">Pts</div>
                    <div className="font-bold text-sm">{player.totalPoints.toFixed(0)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-4">
            All players are assigned to lineup positions
          </p>
        )}
      </div>

      {/* Position Selector Modal */}
      {showPositionModal && selectedPlayer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b">
              <h2 className="text-2xl font-bold">Assign {selectedPlayer.name}</h2>
              <p className="text-sm text-gray-600 mt-1">
                {selectedPlayer.team} • {selectedPlayer.positions.join('/')}
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Eligible Positions</h3>
                <div className="grid grid-cols-3 gap-2">
                  {eligiblePositions.map(position => {
                    const displayPos = position.replace(/\d+$/, '');
                    const currentPlayer = getPlayerInSlot(position);

                    return (
                      <button
                        key={position}
                        onClick={() => handleAssignPosition(position)}
                        className={`p-3 border-2 rounded text-left hover:bg-blue-50 ${
                          currentPlayer
                            ? 'border-gray-300 bg-gray-50'
                            : 'border-blue-300 bg-white'
                        }`}
                      >
                        <div className="font-medium text-sm">{displayPos}</div>
                        {currentPlayer && (
                          <div className="text-xs text-gray-600 mt-1">
                            {currentPlayer.name}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <button
                  onClick={() => handleAssignPosition('BENCH')}
                  className="w-full p-3 border-2 border-gray-300 rounded hover:bg-gray-50"
                >
                  <div className="font-medium">Move to Bench</div>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t">
              <button
                onClick={() => setShowPositionModal(null)}
                className="w-full px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
