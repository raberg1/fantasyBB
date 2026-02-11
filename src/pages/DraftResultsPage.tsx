import { useState, useMemo } from 'react';
import { useDraft } from '../context/DraftContext';
import { usePlayer } from '../context/PlayerContext';
import { useLeague } from '../context/LeagueContext';

type SortColumn = 'pick' | 'round' | 'teamName' | 'playerName' | 'position' | 'points' | 'vor';

export function DraftResultsPage() {
  const { draftState } = useDraft();
  const { players } = usePlayer();
  const { teams } = useLeague();

  const [filterTeam, setFilterTeam] = useState<string>('');
  const [filterRound, setFilterRound] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<SortColumn>('pick');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Enrich picks with player and team data
  const enrichedPicks = useMemo(() => {
    if (!draftState) return [];

    return draftState.picks
      .filter(pick => pick.playerId !== null) // Only show completed picks
      .map(pick => {
        const player = players.find(p => p.id === pick.playerId);
        const team = teams.find(t => t.id === pick.teamId);

        return {
          pick: pick.pick,
          round: pick.round,
          pickInRound: pick.pickInRound,
          teamId: pick.teamId,
          teamName: team?.name || 'Unknown Team',
          playerId: pick.playerId,
          playerName: player?.name || 'Unknown Player',
          playerType: player?.type || '',
          positions: player?.positions.join(', ') || '',
          totalPoints: player?.totalPoints || 0,
          vor: player?.vor || 0,
          isKeeperLocked: pick.isKeeperLocked,
        };
      });
  }, [draftState, players, teams]);

  // Apply filters
  const filteredPicks = useMemo(() => {
    let result = enrichedPicks;

    // Team filter
    if (filterTeam) {
      result = result.filter(pick => pick.teamId === filterTeam);
    }

    // Round filter
    if (filterRound) {
      result = result.filter(pick => pick.round === Number(filterRound));
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(pick =>
        pick.playerName.toLowerCase().includes(term) ||
        pick.teamName.toLowerCase().includes(term)
      );
    }

    return result;
  }, [enrichedPicks, filterTeam, filterRound, searchTerm]);

  // Apply sorting
  const sortedPicks = useMemo(() => {
    const sorted = [...filteredPicks].sort((a, b) => {
      let aVal: any;
      let bVal: any;

      switch (sortColumn) {
        case 'pick':
          aVal = a.pick;
          bVal = b.pick;
          break;
        case 'round':
          aVal = a.round;
          bVal = b.round;
          break;
        case 'teamName':
          aVal = a.teamName;
          bVal = b.teamName;
          break;
        case 'playerName':
          aVal = a.playerName;
          bVal = b.playerName;
          break;
        case 'position':
          aVal = a.positions;
          bVal = b.positions;
          break;
        case 'points':
          aVal = a.totalPoints;
          bVal = b.totalPoints;
          break;
        case 'vor':
          aVal = a.vor;
          bVal = b.vor;
          break;
        default:
          aVal = a.pick;
          bVal = b.pick;
      }

      if (typeof aVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    });

    return sorted;
  }, [filteredPicks, sortColumn, sortDirection]);

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const exportToCSV = () => {
    const headers = ['Pick', 'Round', 'Pick in Round', 'Team', 'Player', 'Type', 'Position', 'Points', 'VOR', 'Keeper'];
    const rows = sortedPicks.map(pick => [
      pick.pick,
      pick.round,
      pick.pickInRound,
      pick.teamName,
      pick.playerName,
      pick.playerType,
      pick.positions,
      pick.totalPoints.toFixed(1),
      pick.vor.toFixed(1),
      pick.isKeeperLocked ? 'Yes' : 'No',
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'draft-results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getSortIcon = (column: SortColumn) => {
    if (sortColumn !== column) return '↕';
    return sortDirection === 'asc' ? '↑' : '↓';
  };

  if (!draftState) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">No draft data available. Please start a draft first.</p>
        </div>
      </div>
    );
  }

  const completedPicks = enrichedPicks.length;
  const totalPicks = draftState.picks.length;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Draft Results</h1>
        <p className="text-gray-600">
          {completedPicks} of {totalPicks} picks completed
        </p>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Search Player/Team</label>
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Filter by Team</label>
            <select
              value={filterTeam}
              onChange={(e) => setFilterTeam(e.target.value)}
              className="w-full border rounded px-3 py-2"
            >
              <option value="">All Teams</option>
              {teams.map(team => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Filter by Round</label>
            <select
              value={filterRound}
              onChange={(e) => setFilterRound(e.target.value)}
              className="w-full border rounded px-3 py-2"
            >
              <option value="">All Rounds</option>
              {Array.from({ length: 25 }, (_, i) => i + 1).map(round => (
                <option key={round} value={round}>Round {round}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={exportToCSV}
              className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              📥 Export to CSV
            </button>
          </div>
        </div>

        <div className="mt-4 text-sm text-gray-600">
          Showing {sortedPicks.length} pick{sortedPicks.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Results Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b-2">
              <tr>
                <th
                  className="text-left py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('pick')}
                >
                  Pick {getSortIcon('pick')}
                </th>
                <th
                  className="text-left py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('round')}
                >
                  Round {getSortIcon('round')}
                </th>
                <th className="text-left py-3 px-4">Pick in Round</th>
                <th
                  className="text-left py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('teamName')}
                >
                  Team {getSortIcon('teamName')}
                </th>
                <th
                  className="text-left py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('playerName')}
                >
                  Player {getSortIcon('playerName')}
                </th>
                <th
                  className="text-left py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('position')}
                >
                  Position {getSortIcon('position')}
                </th>
                <th
                  className="text-right py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('points')}
                >
                  Points {getSortIcon('points')}
                </th>
                <th
                  className="text-right py-3 px-4 cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('vor')}
                >
                  VOR {getSortIcon('vor')}
                </th>
                <th className="text-center py-3 px-4">Keeper</th>
              </tr>
            </thead>
            <tbody>
              {sortedPicks.length > 0 ? (
                sortedPicks.map((pick) => (
                  <tr
                    key={pick.pick}
                    className={`border-b hover:bg-gray-50 ${pick.isKeeperLocked ? 'bg-blue-50' : ''}`}
                  >
                    <td className="py-3 px-4 font-medium">{pick.pick}</td>
                    <td className="py-3 px-4">{pick.round}</td>
                    <td className="py-3 px-4">{pick.pickInRound}</td>
                    <td className="py-3 px-4">{pick.teamName}</td>
                    <td className="py-3 px-4 font-medium">
                      {pick.playerName}
                      {pick.playerType && (
                        <span className="ml-2 text-xs text-gray-500">({pick.playerType})</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                        {pick.positions}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">{pick.totalPoints.toFixed(1)}</td>
                    <td className="py-3 px-4 text-right font-medium text-blue-600">
                      {pick.vor.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {pick.isKeeperLocked && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                          K
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-gray-500">
                    No picks match your filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
