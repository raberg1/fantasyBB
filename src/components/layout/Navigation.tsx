import { Link, useLocation } from 'react-router-dom';
import { useLeague } from '../../context/LeagueContext';
import { usePlayer } from '../../context/PlayerContext';
import { useDraft } from '../../context/DraftContext';

export function Navigation() {
  const location = useLocation();
  const { config } = useLeague();
  const { players } = usePlayer();
  const { progress } = useDraft();

  const navItems = [
    { path: '/setup', label: 'League Setup', enabled: true },
    { path: '/import', label: 'Import Players', enabled: !!config },
    { path: '/keepers', label: 'Keepers', enabled: !!config && players.length > 0 },
    { path: '/draft', label: 'Draft Board', enabled: !!config && players.length > 0 },
    { path: '/draft-results', label: 'Draft Results', enabled: !!config && players.length > 0 },
    { path: '/rosters', label: 'Rosters', enabled: !!config && players.length > 0 },
    { path: '/my-team', label: 'My Team', enabled: !!config?.myTeamId },
    { path: '/queue', label: 'Queue', enabled: !!config && players.length > 0 },
    { path: '/projections', label: 'Projections', enabled: !!config && players.length > 0 },
    { path: '/analysis', label: 'Analysis', enabled: !!config && players.length > 0 },
    { path: '/export', label: 'Export', enabled: !!config },
  ];

  return (
    <nav className="bg-white shadow-md border-b border-gray-200">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex space-x-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const isEnabled = item.enabled;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  px-6 py-4 font-medium transition-colors relative
                  ${
                    isActive
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : isEnabled
                      ? 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                      : 'text-gray-400 cursor-not-allowed'
                  }
                `}
                onClick={(e) => {
                  if (!isEnabled) e.preventDefault();
                }}
              >
                {item.label}
                {item.path === '/draft' && progress > 0 && progress < 100 && (
                  <span className="ml-2 text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">
                    {Math.round(progress)}%
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
