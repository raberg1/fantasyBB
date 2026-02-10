import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import { useDraft } from '../context/DraftContext';

export function ExportPage() {
  const { config, teams } = useLeague();
  const { players } = usePlayer();
  const { draftState } = useDraft();

  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csv = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((header) => {
          const value = row[header];
          return typeof value === 'string' && value.includes(',')
            ? `"${value}"`
            : value;
        }).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleExportDraft = () => {
    if (!draftState) return;

    const draftData = draftState.picks
      .filter((pick) => pick.playerId)
      .map((pick) => {
        const player = players.find((p) => p.id === pick.playerId);
        const team = teams.find((t) => t.id === pick.teamId);
        return {
          Round: pick.round,
          Pick: pick.pick,
          Team: team?.name || '',
          Player: player?.name || '',
          Position: player?.positions.join('/') || '',
          MLBTeam: player?.team || '',
          TotalPoints: player?.totalPoints.toFixed(0) || '',
          PPG: player?.pointsPerGame.toFixed(2) || '',
          VOR: player?.vor.toFixed(1) || '',
        };
      });

    exportToCSV(draftData, 'fantasy_draft_results.csv');
  };

  const handleExportPlayers = () => {
    const playerData = players.map((p) => ({
      Name: p.name,
      Team: p.team,
      Positions: p.positions.join('/'),
      Type: p.playerType,
      TotalPoints: p.totalPoints.toFixed(0),
      PointsPerGame: p.pointsPerGame.toFixed(2),
      VOR: p.vor.toFixed(1),
      VORRank: p.vorRank || '',
      ADP: p.adp || '',
      Drafted: p.isDrafted ? 'Yes' : 'No',
      DraftedBy: p.draftedBy || '',
      DraftRound: p.draftRound || '',
    }));

    exportToCSV(playerData, 'fantasy_players.csv');
  };

  const handleExportTeams = () => {
    const teamData = teams.map((team) => {
      const roster = players.filter((p) => p.draftedBy === team.id);
      return {
        Team: team.name,
        Owner: team.owner,
        DraftPosition: team.draftPosition,
        RosterSize: roster.length,
        TotalPoints: roster.reduce((sum, p) => sum + p.totalPoints, 0).toFixed(0),
        AvgPPG: (roster.reduce((sum, p) => sum + p.pointsPerGame, 0) / roster.length).toFixed(2),
      };
    });

    exportToCSV(teamData, 'fantasy_teams.csv');
  };

  if (!config) {
    return (
      <div className="card">
        <p className="text-gray-600">Please complete league setup first.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="card">
        <h2 className="text-2xl font-bold mb-4">Export Data</h2>
        <p className="text-gray-600 mb-6">
          Download your league data as CSV files for analysis or record-keeping.
        </p>

        <div className="space-y-4">
          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Draft Results</h3>
                <p className="text-sm text-gray-600">
                  Complete draft board with all picks and player details
                </p>
              </div>
              <button
                onClick={handleExportDraft}
                className="btn-primary"
                disabled={!draftState || draftState.picks.every((p) => !p.playerId)}
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">All Players</h3>
                <p className="text-sm text-gray-600">
                  Player projections, VOR, and draft status
                </p>
              </div>
              <button
                onClick={handleExportPlayers}
                className="btn-primary"
                disabled={players.length === 0}
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Team Summaries</h3>
                <p className="text-sm text-gray-600">
                  Team rosters and projected standings
                </p>
              </div>
              <button
                onClick={handleExportTeams}
                className="btn-primary"
                disabled={teams.length === 0}
              >
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      {players.length > 0 && (
        <div className="card">
          <h3 className="text-xl font-bold mb-4">League Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">{players.length}</div>
              <div className="text-sm text-gray-600">Total Players</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {players.filter((p) => p.isDrafted).length}
              </div>
              <div className="text-sm text-gray-600">Drafted</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-600">
                {players.filter((p) => !p.isDrafted).length}
              </div>
              <div className="text-sm text-gray-600">Available</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-600">
                {draftState ? Math.round((draftState.picks.filter((p) => p.playerId).length / draftState.picks.length) * 100) : 0}%
              </div>
              <div className="text-sm text-gray-600">Draft Complete</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
