import { useState, useMemo } from 'react';
import { Team, Player, DraftPickAssignment } from '../../types';

interface KeeperSelectorProps {
  team: Team;
  players: Player[];
  draftOrder: DraftPickAssignment[];
  onAdd: (playerId: string, round: number) => void;
  onClose: () => void;
}

export function KeeperSelector({
  team,
  players,
  draftOrder,
  onAdd,
  onClose,
}: KeeperSelectorProps) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [selectedRound, setSelectedRound] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');

  // Get available players (not already keepers)
  const availablePlayers = useMemo(() => {
    // Get names of players already kept by this team
    const teamKeeperNames = new Set(
      team.keepers
        .map((k) => players.find((p) => p.id === k.playerId)?.name)
        .filter(Boolean)
    );

    return players
      .filter((p) => {
        // Exclude if already a keeper
        if (p.isKeeper) return false;

        // Exclude if this team already has a keeper with the same name
        // (prevents adding both Ohtani versions)
        if (teamKeeperNames.has(p.name)) return false;

        return true;
      })
      .sort((a, b) => b.vor - a.vor);
  }, [players, team.keepers]);

  // Filter by search
  const filteredPlayers = useMemo(() => {
    if (!searchTerm) return availablePlayers;
    const term = searchTerm.toLowerCase();
    return availablePlayers.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.team.toLowerCase().includes(term) ||
        p.positions.some((pos) => pos.toLowerCase().includes(term))
    );
  }, [availablePlayers, searchTerm]);

  // Get available rounds for this team
  const availableRounds = useMemo(() => {
    const teamPicks = draftOrder.filter((p) => p.teamId === team.id);
    const usedRounds = new Set(team.keepers.map((k) => k.round));
    return Array.from(new Set(teamPicks.map((p) => p.round)))
      .filter((round) => !usedRounds.has(round))
      .sort((a, b) => a - b);
  }, [draftOrder, team]);

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);

  const canAdd = selectedPlayerId && selectedRound && availableRounds.includes(selectedRound);

  const handleSubmit = () => {
    if (canAdd) {
      onAdd(selectedPlayerId, selectedRound);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold">Add Keeper for {team.name}</h2>
          <p className="text-sm text-gray-600 mt-1">
            Select a player and the round you want to keep them in
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Round Selector */}
          <div>
            <label className="block text-sm font-medium mb-2">Keeper Round *</label>
            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(Number(e.target.value))}
              className="w-full border rounded px-3 py-2"
            >
              {availableRounds.length > 0 ? (
                availableRounds.map((round) => (
                  <option key={round} value={round}>
                    Round {round}
                  </option>
                ))
              ) : (
                <option value="">No available rounds</option>
              )}
            </select>
            {availableRounds.length === 0 && (
              <p className="text-sm text-red-600 mt-1">
                All rounds for this team already have keepers or no picks available
              </p>
            )}
          </div>

          {/* Player Search */}
          <div>
            <label className="block text-sm font-medium mb-2">Select Player *</label>
            <input
              type="text"
              placeholder="Search by name, team, or position..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border rounded px-3 py-2 mb-3"
            />

            {/* Player List */}
            <div className="border rounded max-h-64 overflow-y-auto">
              {filteredPlayers.length > 0 ? (
                filteredPlayers.slice(0, 50).map((player) => (
                  <div
                    key={player.id}
                    onClick={() => setSelectedPlayerId(player.id)}
                    className={`p-3 border-b cursor-pointer hover:bg-gray-50 ${
                      selectedPlayerId === player.id ? 'bg-blue-50 border-blue-200' : ''
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="font-medium">
                          {player.name} {player.type && `(${player.type})`}
                        </div>
                        <div className="text-sm text-gray-600">
                          {player.team} • {player.positions.join('/')}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600">VOR</div>
                        <div className="font-bold">{player.vor.toFixed(1)}</div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  No players found matching "{searchTerm}"
                </div>
              )}
            </div>
            {filteredPlayers.length > 50 && (
              <p className="text-sm text-gray-600 mt-2">
                Showing top 50 of {filteredPlayers.length} players. Refine your search to see more.
              </p>
            )}
          </div>

          {/* Selected Player Preview */}
          {selectedPlayer && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded">
              <h4 className="font-semibold mb-2">Selected Keeper</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-600">Player</div>
                  <div className="font-medium">
                    {selectedPlayer.name} {selectedPlayer.type && `(${selectedPlayer.type})`}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600">Team / Position</div>
                  <div className="font-medium">
                    {selectedPlayer.team} • {selectedPlayer.positions.join('/')}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600">Projected Points</div>
                  <div className="font-medium">{selectedPlayer.totalPoints.toFixed(1)}</div>
                </div>
                <div>
                  <div className="text-gray-600">VOR</div>
                  <div className="font-medium">{selectedPlayer.vor.toFixed(1)}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canAdd}
            className={`px-6 py-2 rounded font-medium ${
              canAdd
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Add Keeper
          </button>
        </div>
      </div>
    </div>
  );
}
