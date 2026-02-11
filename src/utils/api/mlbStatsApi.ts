/**
 * MLB Stats API client for fetching position eligibility data
 */

/**
 * Map MLB position codes to our PlayerPosition format
 */
const POSITION_MAP: Record<string, string> = {
  'C': 'C',
  '1B': '1B',
  '2B': '2B',
  '3B': '3B',
  'SS': 'SS',
  'LF': 'OF',
  'CF': 'OF',
  'RF': 'OF',
  'OF': 'OF',
  'DH': 'DH',
  'P': 'SP',
};

interface PlayerPositionResult {
  positions: string[];
  totalGames: number;
}

/**
 * Fetch position eligibility for a player from MLB Stats API
 * Returns positions where player appeared in 5+ games in 2025
 *
 * For players with <5 games at any position:
 * - If 1-4 total games → veteran with limited playing time → assign DH
 * - If 0 games → prospect/injured → return empty (keep projection position)
 */
export async function fetchPlayerPositions(
  mlbamId: number,
  minGames: number = 5
): Promise<PlayerPositionResult> {
  try {
    // Fetch fielding stats to get position-by-position breakdowns
    const url = `https://statsapi.mlb.com/api/v1/people/${mlbamId}/stats?stats=season&season=2025&group=fielding`;

    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`Failed to fetch positions for MLBAM ID ${mlbamId}`);
      return { positions: [], totalGames: 0 };
    }

    const data = await response.json();
    const splits = data.stats?.[0]?.splits;

    if (!splits || splits.length === 0) {
      // No 2025 data - likely a prospect or didn't play
      return { positions: [], totalGames: 0 };
    }

    // Count games at each position
    const positionGames: Record<string, number> = {};
    let totalGames = 0;

    splits.forEach((split: any) => {
      const position = split.position?.abbreviation;
      const games = split.stat?.gamesPlayed || 0;

      if (position && games > 0) {
        const mappedPosition = POSITION_MAP[position];
        if (mappedPosition) {
          positionGames[mappedPosition] = (positionGames[mappedPosition] || 0) + games;
          totalGames = Math.max(totalGames, games);
        }
      }
    });

    // Get positions that meet the minimum games threshold
    const eligiblePositions = Object.entries(positionGames)
      .filter(([_, games]) => games >= minGames)
      .map(([pos, _]) => pos);

    // If player has eligible positions, return them
    if (eligiblePositions.length > 0) {
      return { positions: eligiblePositions, totalGames };
    }

    // Player has 1-4 games total → veteran with limited playing time → DH
    if (totalGames > 0 && totalGames < minGames) {
      return { positions: ['DH'], totalGames };
    }

    // No games in 2025 → prospect or injured → return empty (keep their projection position)
    return { positions: [], totalGames: 0 };
  } catch (error) {
    console.error(`Error fetching positions for MLBAM ID ${mlbamId}:`, error);
    return { positions: [], totalGames: 0 };
  }
}

/**
 * Fetch positions for multiple players
 * Uses rate limiting to avoid overwhelming the API
 */
export async function fetchMultiplePlayerPositions(
  mlbamIds: number[],
  minGames: number = 5,
  onProgress?: (current: number, total: number) => void
): Promise<Map<number, PlayerPositionResult>> {
  const positionMap = new Map<number, PlayerPositionResult>();

  // Process in batches with delay to avoid rate limiting
  const BATCH_SIZE = 50;  // Increased from 10 to 50 for faster processing
  const DELAY_MS = 300;   // Reduced from 1000ms to 300ms

  for (let i = 0; i < mlbamIds.length; i += BATCH_SIZE) {
    const batch = mlbamIds.slice(i, i + BATCH_SIZE);

    // Fetch batch in parallel
    const results = await Promise.all(
      batch.map(async (mlbamId) => {
        const result = await fetchPlayerPositions(mlbamId, minGames);
        return { mlbamId, result };
      })
    );

    // Store all results (even empty ones, so we can track DH assignments)
    results.forEach(({ mlbamId, result }) => {
      positionMap.set(mlbamId, result);
    });

    // Report progress
    if (onProgress) {
      onProgress(Math.min(i + BATCH_SIZE, mlbamIds.length), mlbamIds.length);
    }

    // Delay between batches (except for last batch)
    if (i + BATCH_SIZE < mlbamIds.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_MS));
    }
  }

  return positionMap;
}
