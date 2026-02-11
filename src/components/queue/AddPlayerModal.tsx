import { useState, useMemo } from 'react';
import { Player } from '../../types';

interface AddPlayerModalProps {
  availablePlayers: Player[];
  onAdd: (playerId: string, notes: string) => void;
  onClose: () => void;
}

export function AddPlayerModal({
  availablePlayers,
  onAdd,
  onClose,
}: AddPlayerModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [filterPosition, setFilterPosition] = useState<string>('ALL');

  // Filter and search players
  const filteredPlayers = useMemo(() => {
    let filtered = availablePlayers;

    // Filter by position
    if (filterPosition !== 'ALL') {
      filtered = filtered.filter(p => p.positions.includes(filterPosition));
    }

    // Search by name or team
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        p =>
          p.name.toLowerCase().includes(term) ||
          p.team.toLowerCase().includes(term)
      );
    }

    // Sort by VOR (highest first)
    return filtered.sort((a, b) => (b.vor || 0) - (a.vor || 0));
  }, [availablePlayers, searchTerm, filterPosition]);

  const selectedPlayer = availablePlayers.find(p => p.id === selectedPlayerId);

  const handleAdd = () => {
    if (selectedPlayerId) {
      onAdd(selectedPlayerId, notes);
    }
  };

  const positions = ['ALL', 'C', '1B', '2B', '3B', 'SS', 'OF', 'UTIL', 'SP', 'RP'];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold">Add Player to Queue</h2>
        </div>

        {/* Search and Filters */}
        <div className="p-6 border-b space-y-4">
          <div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by player name or team..."
              className="w-full px-4 py-2 border border-gray-300 rounded"
              autoFocus
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            {positions.map(pos => (
              <button
                key={pos}
                onClick={() => setFilterPosition(pos)}
                className={`px-3 py-1 rounded text-sm ${
                  filterPosition === pos
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>

          <div className="text-sm text-gray-600">
            {filteredPlayers.length} player{filteredPlayers.length !== 1 ? 's' : ''} available
          </div>
        </div>

        {/* Player List */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredPlayers.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No players found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredPlayers.slice(0, 100).map(player => (
                <button
                  key={player.id}
                  onClick={() => setSelectedPlayerId(player.id)}
                  className={`w-full text-left p-3 rounded border-2 transition-colors ${
                    selectedPlayerId === player.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium">{player.name}</div>
                      <div className="text-sm text-gray-600">
                        {player.team} • {player.positions.join('/')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-600">VOR</div>
                      <div className="font-bold">
                        {player.vor !== undefined ? player.vor.toFixed(1) : 'N/A'}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
              {filteredPlayers.length > 100 && (
                <p className="text-sm text-gray-500 text-center py-2">
                  Showing first 100 players. Refine your search to see more.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Selected Player Details & Notes */}
        {selectedPlayer && (
          <div className="p-6 border-t bg-gray-50">
            <h3 className="font-semibold mb-3">Add Notes (Optional)</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about why you're interested in this player..."
              className="w-full px-3 py-2 border border-gray-300 rounded"
              rows={3}
            />
          </div>
        )}

        {/* Footer */}
        <div className="p-6 border-t flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={!selectedPlayerId}
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Add to Queue
          </button>
        </div>
      </div>
    </div>
  );
}
