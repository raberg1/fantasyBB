import { PitchingStats, ScoringBreakdown, PlayerType, ScoringWeights } from '../../types';

/**
 * Parse innings pitched from decimal notation to actual innings
 * FanGraphs uses fractional notation: 180.1 = 180 and 1/3 innings
 * .1 = 1/3 inning, .2 = 2/3 inning
 */
export function parseInningsPitched(ip: number): number {
  const wholePart = Math.floor(ip);
  const fractionalPart = Math.round((ip - wholePart) * 10); // Get the .1 or .2 part

  // Convert fractional part to actual fraction
  // .1 in baseball = 1/3 inning, .2 = 2/3 inning
  const actualFraction = fractionalPart / 3;

  return wholePart + actualFraction;
}

export function calculatePitchingPoints(
  stats: PitchingStats,
  weights: ScoringWeights['pitching']
): ScoringBreakdown {
  const contributions: Array<{
    stat: string;
    value: number;
    weight: number;
    points: number;
  }> = [];

  // Parse IP to handle fractional notation
  const fullInnings = parseInningsPitched(stats.IP);

  contributions.push({
    stat: 'IP',
    value: fullInnings,
    weight: weights.IP,
    points: fullInnings * weights.IP,  // +3 per inning by default
  });

  // Strikeouts
  contributions.push({
    stat: 'K',
    value: stats.K,
    weight: weights.K,
    points: stats.K * weights.K,
  });

  // Wins (high value)
  contributions.push({
    stat: 'W',
    value: stats.W,
    weight: weights.W,
    points: stats.W * weights.W,  // +10 by default
  });

  // Losses (negative)
  contributions.push({
    stat: 'L',
    value: stats.L,
    weight: weights.L,
    points: stats.L * weights.L,  // -5 by default
  });

  // Saves (high value)
  contributions.push({
    stat: 'SV',
    value: stats.SV,
    weight: weights.SV,
    points: stats.SV * weights.SV,  // +10 by default
  });

  // Blown saves (negative)
  contributions.push({
    stat: 'BS',
    value: stats.BS,
    weight: weights.BS,
    points: stats.BS * weights.BS,  // -5 by default
  });

  // Complete games
  contributions.push({
    stat: 'CG',
    value: stats.CG,
    weight: weights.CG,
    points: stats.CG * weights.CG,  // +5 by default
  });

  // Shutouts
  contributions.push({
    stat: 'SHO',
    value: stats.SHO,
    weight: weights.SHO,
    points: stats.SHO * weights.SHO,  // +10 by default
  });

  // No-hitters (rare)
  contributions.push({
    stat: 'NH',
    value: stats.NH,
    weight: weights.NH,
    points: stats.NH * weights.NH,  // +20 by default
  });

  // Perfect games (very rare)
  contributions.push({
    stat: 'PG',
    value: stats.PG,
    weight: weights.PG,
    points: stats.PG * weights.PG,  // +30 by default
  });

  // Earned runs (negative)
  contributions.push({
    stat: 'ER',
    value: stats.ER,
    weight: weights.ER,
    points: stats.ER * weights.ER,  // -1 by default
  });

  // Hits allowed (negative)
  contributions.push({
    stat: 'H',
    value: stats.H,
    weight: weights.H,
    points: stats.H * weights.H,  // -1 by default
  });

  // Walks allowed (negative)
  contributions.push({
    stat: 'BB',
    value: stats.BB,
    weight: weights.BB,
    points: stats.BB * weights.BB,  // -1 by default
  });

  // Hit batsmen (negative)
  contributions.push({
    stat: 'HB',
    value: stats.HB,
    weight: weights.HB,
    points: stats.HB * weights.HB,  // -1 by default
  });

  // Wild pitches (negative)
  contributions.push({
    stat: 'WP',
    value: stats.WP,
    weight: weights.WP,
    points: stats.WP * weights.WP,  // -1 by default
  });

  // Balks (negative)
  contributions.push({
    stat: 'BK',
    value: stats.BK,
    weight: weights.BK,
    points: stats.BK * weights.BK,  // -1 by default
  });

  // Errors (negative)
  contributions.push({
    stat: 'E',
    value: stats.E,
    weight: weights.E,
    points: stats.E * weights.E,  // -1 by default
  });

  const totalPoints = contributions.reduce((sum, c) => sum + c.points, 0);
  const pointsPerGame = stats.G > 0 ? totalPoints / stats.G : 0;

  return {
    playerId: '',  // Will be set by caller
    playerType: PlayerType.PITCHER,
    statContributions: contributions,
    totalPoints,
    pointsPerGame,
    efficiency: {
      ipEfficiency: fullInnings > 0 ? totalPoints / fullInnings : 0,
      gsEfficiency: stats.GS > 0 ? totalPoints / stats.GS : 0,
    },
  };
}
