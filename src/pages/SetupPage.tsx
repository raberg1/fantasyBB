import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLeague } from '../context/LeagueContext';
import { ScoringWeights } from '../types';

export function SetupPage() {
  const { config, teams, createLeague, updateConfig, updateScoringWeights, updateTeam } = useLeague();
  const navigate = useNavigate();

  const [leagueName, setLeagueName] = useState('');
  const [teamCount, setTeamCount] = useState(12);
  const [editingScoring, setEditingScoring] = useState(false);
  const [scoringWeights, setScoringWeights] = useState<ScoringWeights | null>(null);

  useEffect(() => {
    if (config) {
      setLeagueName(config.name);
      setTeamCount(config.teamCount);
      setScoringWeights(config.scoringWeights);
    }
  }, [config]);

  const handleCreateLeague = () => {
    if (!leagueName.trim()) {
      alert('Please enter a league name');
      return;
    }
    createLeague(leagueName, teamCount);
  };

  const handleSaveScoring = () => {
    if (scoringWeights) {
      updateScoringWeights(scoringWeights);
      setEditingScoring(false);
    }
  };

  const handleUpdateTeamName = (teamId: string, name: string) => {
    updateTeam(teamId, { name });
  };

  const handleUpdateTeamOwner = (teamId: string, owner: string) => {
    updateTeam(teamId, { owner });
  };

  if (!config) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card">
          <h2 className="text-2xl font-bold mb-6">Create Fantasy League</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                League Name
              </label>
              <input
                type="text"
                className="input-field w-full"
                placeholder="Enter league name"
                value={leagueName}
                onChange={(e) => setLeagueName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Teams
              </label>
              <input
                type="number"
                className="input-field w-32"
                min="4"
                max="20"
                value={teamCount}
                onChange={(e) => setTeamCount(parseInt(e.target.value))}
              />
            </div>

            <button onClick={handleCreateLeague} className="btn-primary w-full">
              Create League
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-2xl font-bold mb-4">League Configuration</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium">League Name:</span> {config.name}
          </div>
          <div>
            <span className="font-medium">Teams:</span> {config.teamCount}
          </div>
          <div>
            <span className="font-medium">Rounds:</span> {config.roundCount}
          </div>
          <div>
            <span className="font-medium">Max Keepers:</span> {config.maxKeepers}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Teams</h2>
        </div>
        <div className="space-y-3">
          {teams.map((team, index) => (
            <div key={team.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <span className="font-bold text-gray-500 w-8">#{index + 1}</span>
              <input
                type="text"
                className="input-field flex-1"
                placeholder="Team Name"
                value={team.name}
                onChange={(e) => handleUpdateTeamName(team.id, e.target.value)}
              />
              <input
                type="text"
                className="input-field flex-1"
                placeholder="Owner Name"
                value={team.owner}
                onChange={(e) => handleUpdateTeamOwner(team.id, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="text-2xl font-bold mb-4">My Team</h2>
        <p className="text-sm text-gray-600 mb-4">
          Select which team you're managing. This enables the "My Team" page and shows alerts during the draft when it's your pick.
        </p>
        <select
          value={config.myTeamId || ''}
          onChange={(e) => updateConfig({ myTeamId: e.target.value || undefined })}
          className="input-field w-full max-w-md"
        >
          <option value="">-- Select Your Team --</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name} {team.owner && `(${team.owner})`}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Scoring Weights</h2>
          <button
            onClick={() => setEditingScoring(!editingScoring)}
            className="btn-secondary"
          >
            {editingScoring ? 'Cancel' : 'Edit'}
          </button>
        </div>

        {editingScoring && scoringWeights ? (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-3">Hitting</h3>
              <div className="grid grid-cols-4 gap-3">
                {Object.entries(scoringWeights.hitting).map(([stat, value]) => (
                  <div key={stat}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {stat}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      className="input-field w-full"
                      value={value}
                      onChange={(e) =>
                        setScoringWeights({
                          ...scoringWeights,
                          hitting: {
                            ...scoringWeights.hitting,
                            [stat]: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-3">Pitching</h3>
              <div className="grid grid-cols-4 gap-3">
                {Object.entries(scoringWeights.pitching).map(([stat, value]) => (
                  <div key={stat}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {stat}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      className="input-field w-full"
                      value={value}
                      onChange={(e) =>
                        setScoringWeights({
                          ...scoringWeights,
                          pitching: {
                            ...scoringWeights.pitching,
                            [stat]: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <button onClick={handleSaveScoring} className="btn-primary">
              Save Scoring Weights
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold mb-2 text-gray-600">Hitting</h3>
              <div className="text-xs space-y-1">
                {scoringWeights && Object.entries(scoringWeights.hitting).map(([stat, value]) => (
                  <div key={stat} className="flex justify-between">
                    <span>{stat}:</span>
                    <span className="font-medium">{value > 0 ? '+' : ''}{value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-2 text-gray-600">Pitching</h3>
              <div className="text-xs space-y-1">
                {scoringWeights && Object.entries(scoringWeights.pitching).map(([stat, value]) => (
                  <div key={stat} className="flex justify-between">
                    <span>{stat}:</span>
                    <span className="font-medium">{value > 0 ? '+' : ''}{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => navigate('/import')}
          className="btn-primary"
        >
          Next: Import Players →
        </button>
      </div>
    </div>
  );
}
