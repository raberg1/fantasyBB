import { useState } from 'react';
import { Team, Player, DraftPickAssignment } from '../../types';
import { calculatePicksRemaining } from '../../utils/helpers/keeperHelpers';
import { KeeperSelector } from './KeeperSelector';

interface TeamKeeperPanelProps {
  team: Team;
  players: Player[];
  draftOrder: DraftPickAssignment[];
  maxKeepers: number;
  onAddKeeper: (teamId: string, playerId: string, round: number) => void;
  onRemoveKeeper: (teamId: string, playerId: string) => void;
}

export function TeamKeeperPanel({
  team,
  players,
  draftOrder,
  maxKeepers,
  onAddKeeper,
  onRemoveKeeper,
}: TeamKeeperPanelProps) {
  const [showKeeperSelector, setShowKeeperSelector] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const picksInfo = calculatePicksRemaining(team, draftOrder);
  const canAddMore = team.keepers.length < maxKeepers;

  // Get keeper players - deduplicate by playerId to avoid showing duplicates
  const keeperPlayers = players.filter(
    (p) => p.isKeeper && p.keeperInfo?.teamId === team.id
  );

  // Deduplicate by checking if playerId exists in team.keepers
  const validKeeperPlayers = keeperPlayers.filter((p) =>
    team.keepers.some((k) => k.playerId === p.id)
  );

  return (
    <div className="card border-2">
      {/* Header */}
      <div
        className="flex justify-between items-center cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">{isExpanded ? '▼' : '►'}</span>
          <div>
            <h3 className="font-bold text-lg">{team.name}</h3>
            <p className="text-sm text-gray-600">
              {team.keepers.length} keeper{team.keepers.length !== 1 ? 's' : ''} •{' '}
              {picksInfo.remaining} pick{picksInfo.remaining !== 1 ? 's' : ''} remaining
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-sm text-gray-600">Total Picks</div>
          <div className="text-2xl font-bold">{picksInfo.total}</div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Picks Summary */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded">
            <div>
              <div className="text-sm text-gray-600">Total Picks</div>
              <div className="text-xl font-bold">{picksInfo.total}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Keepers</div>
              <div className="text-xl font-bold">{picksInfo.keepers}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Remaining</div>
              <div className="text-xl font-bold">{picksInfo.remaining}</div>
            </div>
          </div>

          {/* Keepers List */}
          {validKeeperPlayers.length > 0 ? (
            <div className="space-y-2">
              <h4 className="font-semibold">Current Keepers</h4>
              {validKeeperPlayers.map((player) => (
                <div
                  key={player.id}
                  className="flex justify-between items-center p-3 bg-blue-50 border border-blue-200 rounded"
                >
                  <div className="flex-1">
                    <div className="font-medium">
                      {player.name} {player.type && `(${player.type})`}
                    </div>
                    <div className="text-sm text-gray-600">
                      {player.team} • {player.positions.join('/')} • Round{' '}
                      {player.keeperInfo?.round}
                    </div>
                  </div>
                  <div className="text-right mr-4">
                    <div className="text-sm text-gray-600">Projected Points</div>
                    <div className="font-bold">{player.totalPoints.toFixed(1)}</div>
                  </div>
                  <button
                    onClick={() => onRemoveKeeper(team.id, player.id)}
                    className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500">
              No keepers assigned yet
            </div>
          )}

          {/* Add Keeper Button */}
          <button
            onClick={() => setShowKeeperSelector(true)}
            disabled={!canAddMore}
            className={`w-full px-4 py-2 rounded font-medium ${
              canAddMore
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            title={!canAddMore ? `Maximum ${maxKeepers} keepers per team` : ''}
          >
            {canAddMore
              ? '+ Add Keeper'
              : `Maximum ${maxKeepers} keepers reached`}
          </button>
        </div>
      )}

      {/* Keeper Selector Modal */}
      {showKeeperSelector && (
        <KeeperSelector
          team={team}
          players={players}
          draftOrder={draftOrder}
          onAdd={(playerId, round) => {
            onAddKeeper(team.id, playerId, round);
            setShowKeeperSelector(false);
          }}
          onClose={() => setShowKeeperSelector(false)}
        />
      )}
    </div>
  );
}
