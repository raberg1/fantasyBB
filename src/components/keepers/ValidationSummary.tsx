import { Team } from '../../types';

interface ValidationSummaryProps {
  errors: Map<string, string[]>;
  teams: Team[];
}

export function ValidationSummary({ errors, teams }: ValidationSummaryProps) {
  const isValid = errors.size === 0;

  if (isValid) {
    return (
      <div className="card bg-green-50 border-green-200">
        <div className="flex items-center gap-2">
          <span className="text-2xl">✓</span>
          <div>
            <h3 className="font-bold text-green-800">Ready to Draft!</h3>
            <p className="text-sm text-green-700">
              All teams have valid keeper configurations and draft picks
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-red-50 border-red-200">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">⚠️</span>
        <div>
          <h3 className="font-bold text-red-800">Validation Errors</h3>
          <p className="text-sm text-red-700">
            Fix the following issues before continuing to draft
          </p>
        </div>
      </div>

      <div className="space-y-3 mt-4">
        {Array.from(errors.entries()).map(([teamId, teamErrors]) => {
          const team = teams.find((t) => t.id === teamId);
          return (
            <div key={teamId} className="bg-white rounded p-3 border border-red-200">
              <h4 className="font-semibold text-red-900 mb-2">
                {team?.name || 'Unknown Team'}
              </h4>
              <ul className="list-disc list-inside space-y-1">
                {teamErrors.map((error, index) => (
                  <li key={index} className="text-sm text-red-700">
                    {error}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
        <p className="text-sm text-yellow-800">
          <strong>Tip:</strong> Each team must have exactly 25 draft picks. You can trade picks in
          the Draft Order table below.
        </p>
      </div>
    </div>
  );
}
