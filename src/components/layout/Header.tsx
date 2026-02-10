import { useLeague } from '../../context/LeagueContext';

export function Header() {
  const { config } = useLeague();

  return (
    <header className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Fantasy Baseball Draft Assistant</h1>
            {config && (
              <p className="text-blue-100 mt-1">
                {config.name} • {config.teamCount} Teams • {config.roundCount} Rounds
              </p>
            )}
          </div>
          {config && (
            <div className="text-right text-sm text-blue-100">
              <p>Max {config.maxKeepers} Keepers</p>
              <p>{config.maxKeeperYears} Year Limit</p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
