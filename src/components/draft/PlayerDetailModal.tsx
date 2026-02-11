import { useEffect, useState } from 'react';
import { Player, PlayerType } from '../../types';
import { fetchPlayerNews } from '../../utils/api/playerNews';
import { PlayerNews } from '../../types/queue';

interface PlayerDetailModalProps {
  player: Player;
  onClose: () => void;
  onDraft: () => void;
}

export function PlayerDetailModal({ player, onClose, onDraft }: PlayerDetailModalProps) {
  const [news, setNews] = useState<PlayerNews[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);

  useEffect(() => {
    const loadNews = async () => {
      setLoadingNews(true);
      try {
        const playerNews = await fetchPlayerNews(player.name, player.team);
        setNews(playerNews);
      } catch (error) {
        console.error('Failed to load news:', error);
      } finally {
        setLoadingNews(false);
      }
    };

    loadNews();
  }, [player.name, player.team]);

  const isHitter = player.playerType === PlayerType.HITTER;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b bg-gray-50">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold">{player.name}</h2>
              <div className="text-gray-600 mt-1">
                {player.team} • {player.positions.join('/')}
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Key Stats */}
          <div className="grid grid-cols-4 gap-4 mt-4">
            <div className="bg-white rounded p-3 text-center">
              <div className="text-xs text-gray-600">VOR</div>
              <div className="text-xl font-bold text-blue-600">
                {player.vor?.toFixed(1) || 'N/A'}
              </div>
            </div>
            <div className="bg-white rounded p-3 text-center">
              <div className="text-xs text-gray-600">Total Points</div>
              <div className="text-xl font-bold">{player.totalPoints.toFixed(0)}</div>
            </div>
            <div className="bg-white rounded p-3 text-center">
              <div className="text-xs text-gray-600">P/PG</div>
              <div className="text-sm font-bold">
                {player.totalPoints.toFixed(0)} / {isHitter
                  ? (player.hittingStats?.G || 0)
                  : (player.pitchingStats?.G || 0)}
              </div>
              <div className="text-lg font-bold text-blue-600 mt-1">
                = {player.pointsPerGame.toFixed(2)}
              </div>
            </div>
            <div className="bg-white rounded p-3 text-center">
              <div className="text-xs text-gray-600">ADP</div>
              <div className="text-xl font-bold">
                {player.adp !== undefined ? player.adp.toFixed(0) : 'N/A'}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Detailed Stats */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">Detailed Statistics</h3>

            {isHitter ? (
              <div className="bg-gray-50 rounded p-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs text-gray-600">Games</div>
                    <div className="font-semibold">{player.hittingStats?.G || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">P/PG</div>
                    <div className="font-semibold">{player.pointsPerGame.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">At Bats</div>
                    <div className="font-semibold">{player.hittingStats?.AB || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Hits</div>
                    <div className="font-semibold">{player.hittingStats?.H || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Doubles</div>
                    <div className="font-semibold">{player.hittingStats?.['2B'] || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Triples</div>
                    <div className="font-semibold">{player.hittingStats?.['3B'] || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Home Runs</div>
                    <div className="font-semibold">{player.hittingStats?.HR || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Runs</div>
                    <div className="font-semibold">{player.hittingStats?.R || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">RBI</div>
                    <div className="font-semibold">{player.hittingStats?.RBI || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Stolen Bases</div>
                    <div className="font-semibold">{player.hittingStats?.SB || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Caught Stealing</div>
                    <div className="font-semibold">{player.hittingStats?.CS || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Walks</div>
                    <div className="font-semibold">{player.hittingStats?.BB || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Strikeouts</div>
                    <div className="font-semibold">{player.hittingStats?.SO || 0}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded p-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-xs text-gray-600">Games</div>
                    <div className="font-semibold">{player.pitchingStats?.G || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">P/PG</div>
                    <div className="font-semibold">{player.pointsPerGame.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Innings Pitched</div>
                    <div className="font-semibold">{player.pitchingStats?.IP || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Strikeouts</div>
                    <div className="font-semibold">{player.pitchingStats?.K || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Wins</div>
                    <div className="font-semibold">{player.pitchingStats?.W || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Saves</div>
                    <div className="font-semibold">{player.pitchingStats?.SV || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">ERA</div>
                    <div className="font-semibold">
                      {player.pitchingStats
                        ? ((player.pitchingStats.ER * 9) / player.pitchingStats.IP).toFixed(2)
                        : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Hits Allowed</div>
                    <div className="font-semibold">{player.pitchingStats?.H || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Walks</div>
                    <div className="font-semibold">{player.pitchingStats?.BB || 0}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600">Earned Runs</div>
                    <div className="font-semibold">{player.pitchingStats?.ER || 0}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Player News */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Player News</h3>

            {loadingNews ? (
              <div className="bg-gray-50 rounded p-4 text-center text-gray-600">
                Loading news...
              </div>
            ) : news.length > 0 ? (
              <div className="space-y-3">
                {news.map((article, index) => (
                  <div key={index} className="bg-gray-50 rounded p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold">{article.headline}</h4>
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
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 rounded p-4 text-center text-gray-600">
                No recent news available
                <p className="text-xs mt-1">News fetching is currently a placeholder feature</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
          >
            Close
          </button>
          <button
            onClick={() => {
              onDraft();
              onClose();
            }}
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
          >
            Draft Player
          </button>
        </div>
      </div>
    </div>
  );
}
