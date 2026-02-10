import { HittingStats, ScoringBreakdown, PlayerType, ScoringWeights } from '../../types';

export function calculateHittingPoints(
  stats: HittingStats,
  weights: ScoringWeights['hitting']
): ScoringBreakdown {
  const contributions: Array<{
    stat: string;
    value: number;
    weight: number;
    points: number;
  }> = [];

  // Base hits - every hit is worth the base value
  contributions.push({
    stat: 'H',
    value: stats.H,
    weight: weights.H,
    points: stats.H * weights.H,
  });

  // Extra base hits - these are BONUSES on top of the H point
  // A double = +1 for H + +1 bonus for 2B = 2 points total for the hit
  contributions.push({
    stat: '2B',
    value: stats['2B'],
    weight: weights['2B'],
    points: stats['2B'] * weights['2B'],
  });

  contributions.push({
    stat: '3B',
    value: stats['3B'],
    weight: weights['3B'],
    points: stats['3B'] * weights['3B'],
  });

  contributions.push({
    stat: 'HR',
    value: stats.HR,
    weight: weights.HR,
    points: stats.HR * weights.HR,
  });

  // Runs and RBIs
  contributions.push({
    stat: 'R',
    value: stats.R,
    weight: weights.R,
    points: stats.R * weights.R,
  });

  contributions.push({
    stat: 'RBI',
    value: stats.RBI,
    weight: weights.RBI,
    points: stats.RBI * weights.RBI,
  });

  // Walks and HBP
  contributions.push({
    stat: 'BB',
    value: stats.BB,
    weight: weights.BB,
    points: stats.BB * weights.BB,
  });

  contributions.push({
    stat: 'HBP',
    value: stats.HBP,
    weight: weights.HBP,
    points: stats.HBP * weights.HBP,
  });

  // Stolen bases (positive) and caught stealing (negative)
  contributions.push({
    stat: 'SB',
    value: stats.SB,
    weight: weights.SB,
    points: stats.SB * weights.SB,
  });

  contributions.push({
    stat: 'CS',
    value: stats.CS,
    weight: weights.CS,
    points: stats.CS * weights.CS,  // Negative weight
  });

  // Strikeouts (negative)
  contributions.push({
    stat: 'SO',
    value: stats.SO,
    weight: weights.SO,
    points: stats.SO * weights.SO,  // Negative weight
  });

  // Sacrifice flies and hits
  contributions.push({
    stat: 'SF',
    value: stats.SF,
    weight: weights.SF,
    points: stats.SF * weights.SF,
  });

  contributions.push({
    stat: 'SH',
    value: stats.SH,
    weight: weights.SH,
    points: stats.SH * weights.SH,
  });

  // Outfield assists
  contributions.push({
    stat: 'AOF',
    value: stats.AOF,
    weight: weights.AOF,
    points: stats.AOF * weights.AOF,
  });

  // Cycles (rare)
  contributions.push({
    stat: 'CYC',
    value: stats.CYC,
    weight: weights.CYC,
    points: stats.CYC * weights.CYC,
  });

  // Errors (negative)
  contributions.push({
    stat: 'E',
    value: stats.E,
    weight: weights.E,
    points: stats.E * weights.E,  // Negative weight
  });

  // GIDP (negative)
  contributions.push({
    stat: 'GIDP',
    value: stats.GIDP,
    weight: weights.GIDP,
    points: stats.GIDP * weights.GIDP,  // Negative weight
  });

  const totalPoints = contributions.reduce((sum, c) => sum + c.points, 0);
  const pointsPerGame = stats.G > 0 ? totalPoints / stats.G : 0;

  return {
    playerId: '',  // Will be set by caller
    playerType: PlayerType.HITTER,
    statContributions: contributions,
    totalPoints,
    pointsPerGame,
    efficiency: {
      abEfficiency: stats.AB > 0 ? totalPoints / stats.AB : 0,
    },
  };
}
