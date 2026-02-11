import { useState } from 'react';
import { Team, DraftPickAssignment } from '../../types';

interface DraftOrderTableProps {
  draftOrder: DraftPickAssignment[];
  teams: Team[];
  onChange: (newOrder: DraftPickAssignment[]) => void;
  onReset: () => void;
}

export function DraftOrderTable({
  draftOrder,
  teams,
  onChange,
  onReset,
}: DraftOrderTableProps) {
  const [filterRound, setFilterRound] = useState<number | null>(null);
  const [filterTeam, setFilterTeam] = useState<string | null>(null);

  const handlePickChange = (pickNumber: number, newTeamId: string) => {
    const updatedOrder = draftOrder.map((p) =>
      p.pick === pickNumber ? { ...p, teamId: newTeamId } : p
    );
    onChange(updatedOrder);
  };

  // Apply filters
  const filteredPicks = draftOrder.filter((pick) => {
    if (filterRound && pick.round !== filterRound) return false;
    if (filterTeam && pick.teamId !== filterTeam) return false;
    return true;
  });

  const rounds = Array.from(new Set(draftOrder.map((p) => p.round))).sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex gap-4 items-center">
        <div>
          <label className="block text-sm font-medium mb-1">Filter by Round</label>
          <select
            value={filterRound || ''}
            onChange={(e) => setFilterRound(e.target.value ? Number(e.target.value) : null)}
            className="border rounded px-3 py-2"
          >
            <option value="">All Rounds</option>
            {rounds.map((round) => (
              <option key={round} value={round}>
                Round {round}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Filter by Team</label>
          <select
            value={filterTeam || ''}
            onChange={(e) => setFilterTeam(e.target.value || null)}
            className="border rounded px-3 py-2"
          >
            <option value="">All Teams</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1"></div>

        <button
          onClick={onReset}
          className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
        >
          Reset to Default
        </button>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div
          className="overflow-y-auto"
          style={{ maxHeight: '400px' }}
        >
          <table className="w-full">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-semibold">Pick #</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Round</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Pick in Round</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Team</th>
              </tr>
            </thead>
            <tbody>
              {filteredPicks.map((pick) => {
                const team = teams.find((t) => t.id === pick.teamId);
                return (
                  <tr key={pick.pick} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm font-medium">{pick.pick}</td>
                    <td className="px-4 py-2 text-sm">{pick.round}</td>
                    <td className="px-4 py-2 text-sm">{pick.pickInRound}</td>
                    <td className="px-4 py-2">
                      <select
                        value={pick.teamId}
                        onChange={(e) => handlePickChange(pick.pick, e.target.value)}
                        className="w-full border rounded px-2 py-1 text-sm"
                        style={{
                          backgroundColor: team
                            ? `hsl(${(team.draftPosition * 360) / teams.length}, 70%, 95%)`
                            : 'white',
                        }}
                      >
                        {teams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-sm text-gray-600">
        Showing {filteredPicks.length} of {draftOrder.length} picks
      </p>
    </div>
  );
}
