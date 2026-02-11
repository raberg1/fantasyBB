import { PlayerNews } from '../../types/queue';

interface PlayerNewsSectionProps {
  news: PlayerNews[];
  playerName: string;
  isExpanded: boolean;
  onToggle: () => void;
  onRefresh: () => void;
}

export function PlayerNewsSection({
  news,
  playerName,
  isExpanded,
  onToggle,
  onRefresh,
}: PlayerNewsSectionProps) {
  const hasNews = news.length > 0;

  return (
    <div className="border-t pt-3">
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={onToggle}
          className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900"
        >
          <span>{isExpanded ? '▼' : '▶'}</span>
          <span>Player News {hasNews && `(${news.length})`}</span>
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onRefresh();
          }}
          className="text-xs text-blue-600 hover:text-blue-700"
        >
          Refresh
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3 mt-3">
          {!hasNews ? (
            <div className="bg-gray-50 rounded p-3 text-center">
              <p className="text-sm text-gray-500">No recent news available</p>
              <p className="text-xs text-gray-400 mt-1">
                News fetching is currently a placeholder feature
              </p>
            </div>
          ) : (
            news.map((article, index) => (
              <div key={index} className="bg-gray-50 rounded p-3">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-semibold text-sm">{article.headline}</h4>
                  <span className="text-xs text-gray-500">
                    {new Date(article.publishedAt).toLocaleDateString()}
                  </span>
                </div>

                <p className="text-sm text-gray-700 mb-2">{article.snippet}</p>

                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">{article.source}</span>
                  {article.url && (
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Read more →
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
