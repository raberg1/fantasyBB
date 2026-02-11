import { useState } from 'react';
import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import { useLineup } from '../context/LineupContext';
import { useDraft } from '../context/DraftContext';
import { LineupPosition } from '../types/lineup';
import { isPositionEligible } from '../utils/helpers/lineupHelpers';

export function MyTeamPage() {
  const { teams, config } = useLeague();
  const { players } = usePlayer();
  const { getLineup, assignPlayer, removePlayer, autoAssign, calculateTotals, getBench } = useLineup();
  const { draftState, currentPick } = useDraft();

  const [showPositionModal, setShowPositionModal] = useState<{
    playerId: string;
    currentPosition?: LineupPosition;
  } | null>(null);

  if (!config) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Please complete league setup first.</p>
        </div>
      </div>
    );
  }

  if (!config.myTeamId) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <h2 className="text-xl font-bold mb-4">No Team Selected</h2>
          <p className="text-gray-600 mb-4">
            You haven't selected your team yet. Go to League Setup to choose which team you're managing.
          </p>
          <a
            href="/setup"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Go to Setup
          </a>
        </div>
      </div>
    );
  }

  const myTeam = teams.find(t => t.id === config.myTeamId);
  if (!myTeam) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Team not found.</p>
        </div>
      </div>
    );
  }

  const lineup = getLineup(config.myTeamId);
  const totals = calculateTotals(config.myTeamId, players);
  const benchPlayers = getBench(config.myTeamId, players);

  // Calculate next pick for my team
  const myNextPick = draftState?.picks.find(
    pick => pick.teamId === config.myTeamId && pick.playerId === null && !pick.isKeeperLocked
  );

  const picksUntilMyTurn = myNextPick && currentPick
    ? myNextPick.pick - currentPick.pick
    : null;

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
    if (!showPositionModal || !config.myTeamId) return;

    if (position === 'BENCH') {
      removePlayer(config.myTeamId, showPositionModal.playerId);
    } else {
      assignPlayer(config.myTeamId, showPositionModal.playerId, position);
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
      {/* Header with Draft Status */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">{myTeam.name}</h1>
            <p className="text-blue-100">Your Fantasy Baseball Team</p>
          </div>
          {myNextPick && currentPick && (
            <div className="text-right">
              {picksUntilMyTurn === 0 ? (
                <div className="bg-green-500 text-white px-6 py-3 rounded-lg animate-pulse">
                  <div className="text-2xl font-bold">YOUR PICK!</div>
                  <div className="text-sm">Round {myNextPick.round}, Pick {myNextPick.pickInRound}</div>
                </div>
              ) : picksUntilMyTurn !== null && picksUntilMyTurn > 0 && picksUntilMyTurn <= 5 ? (
                <div className="bg-yellow-500 text-white px-6 py-3 rounded-lg">
                  <div className="text-2xl font-bold">{picksUntilMyTurn} pick{picksUntilMyTurn !== 1 ? 's' : ''} away</div>
                  <div className="text-sm">Round {myNextPick.round}, Pick {myNextPick.pickInRound}</div>
                </div>
              ) : (
                <div className="text-right">
                  <div className="text-sm text-blue-100">Next Pick</div>
                  <div className="text-xl font-bold">Round {myNextPick.round}, Pick {myNextPick.pickInRound}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="flex gap-4">
          <button
            onClick={() => config.myTeamId && autoAssign(config.myTeamId, players)}
            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
          >
            ⚡ Auto-Assign Optimal Lineup
          </button>
          <a
            href="/draft"
            className="flex-1 px-4 py-3 bg-green-600 text-white rounded hover:bg-green-700 font-medium text-center"
          >
            🎯 Go to Draft
          </a>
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
            <div className="p-6 border-b">
              <h2 className="text-2xl font-bold">Assign {selectedPlayer.name}</h2>
              <p className="text-sm text-gray-600 mt-1">
                {selectedPlayer.team} • {selectedPlayer.positions.join('/')}
              </p>
            </div>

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
