import { PlayerNews } from '../../types/queue';

const NEWS_CACHE_DURATION = 60 * 60 * 1000; // 1 hour
const newsCache = new Map<string, { data: PlayerNews[], timestamp: number }>();

/**
 * Fetches news for a specific player
 * Results are cached for 1 hour to avoid excessive API calls
 */
export async function fetchPlayerNews(playerName: string, team: string): Promise<PlayerNews[]> {
  const cacheKey = `${playerName}-${team}`;
  const cached = newsCache.get(cacheKey);

  // Return cached data if fresh
  if (cached && Date.now() - cached.timestamp < NEWS_CACHE_DURATION) {
    return cached.data;
  }

  try {
    const news: PlayerNews[] = await fetchFromNewsAPI(playerName, team);

    // Cache the result
    newsCache.set(cacheKey, { data: news, timestamp: Date.now() });

    return news;
  } catch (error) {
    console.warn(`Failed to fetch news for ${playerName}:`, error);
    return [];
  }
}

/**
 * Clears the entire news cache
 * Useful for forcing a refresh
 */
export function clearNewsCache(): void {
  newsCache.clear();
}

/**
 * Clears cache for a specific player
 */
export function clearPlayerNewsCache(playerName: string, team: string): void {
  const cacheKey = `${playerName}-${team}`;
  newsCache.delete(cacheKey);
}

/**
 * Fetches news from NewsAPI.org
 * Searches for recent articles mentioning the player's name
 */
async function fetchFromNewsAPI(playerName: string, team: string): Promise<PlayerNews[]> {
  const apiKey = import.meta.env.VITE_NEWS_API_KEY;

  if (!apiKey) {
    console.warn('NewsAPI key not configured. Set VITE_NEWS_API_KEY in .env.local');
    return [];
  }

  // Calculate date range (last 14 days for better coverage)
  const toDate = new Date();
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 14);

  const fromDateStr = fromDate.toISOString().split('T')[0];
  const toDateStr = toDate.toISOString().split('T')[0];

  // Search for player name in baseball news, prioritizing fantasy-relevant content
  // Using OR to be less restrictive - player name + baseball context
  const query = `"${playerName}" AND (baseball OR MLB OR fantasy OR injury OR roster OR lineup)`;
  const url = new URL('https://newsapi.org/v2/everything');
  url.searchParams.set('q', query);
  url.searchParams.set('from', fromDateStr);
  url.searchParams.set('to', toDateStr);
  url.searchParams.set('language', 'en');
  url.searchParams.set('sortBy', 'publishedAt'); // Most recent first
  url.searchParams.set('pageSize', '5');
  url.searchParams.set('apiKey', apiKey);

  const response = await fetch(url.toString());

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`NewsAPI error: ${response.status} - ${errorData.message || 'Unknown error'}`);
  }

  const data = await response.json();

  if (!data.articles || !Array.isArray(data.articles)) {
    return [];
  }

  return data.articles.map((article: any) => ({
    headline: article.title || 'No title',
    snippet: article.description || article.content?.substring(0, 200) || 'No description available',
    source: article.source?.name || 'Unknown source',
    publishedAt: article.publishedAt || new Date().toISOString(),
    url: article.url,
  }));
}

/**
 * Fetches news for multiple players in batch
 * More efficient than calling fetchPlayerNews multiple times
 */
export async function fetchBatchPlayerNews(
  players: Array<{ name: string; team: string }>
): Promise<Map<string, PlayerNews[]>> {
  const results = new Map<string, PlayerNews[]>();

  // Fetch news for each player
  // In a real implementation, this could use a batch API endpoint
  await Promise.all(
    players.map(async ({ name, team }) => {
      const news = await fetchPlayerNews(name, team);
      const key = `${name}-${team}`;
      results.set(key, news);
    })
  );

  return results;
}

/**
 * Helper to check if cached news is still fresh
 */
export function hasRecentNews(playerName: string, team: string): boolean {
  const cacheKey = `${playerName}-${team}`;
  const cached = newsCache.get(cacheKey);

  if (!cached) return false;

  return Date.now() - cached.timestamp < NEWS_CACHE_DURATION;
}
