import { Player, ScoringWeights, ScoringBreakdown } from '../../types';
import { calculateHittingPoints } from './hittingScorer';
import { calculatePitchingPoints } from './pitchingScorer';

/**
 * Calculate fantasy points for a player based on their stats and scoring weights
 */
export function calculatePlayerPoints(
  player: Player,
  scoringWeights: ScoringWeights
): ScoringBreakdown {
  if (player.hittingStats) {
    const breakdown = calculateHittingPoints(player.hittingStats, scoringWeights.hitting);
    return {
      ...breakdown,
      playerId: player.id,
    };
  } else if (player.pitchingStats) {
    const breakdown = calculatePitchingPoints(player.pitchingStats, scoringWeights.pitching);
    return {
      ...breakdown,
      playerId: player.id,
    };
  } else {
    throw new Error(`Player ${player.name} has no stats`);
  }
}

/**
 * Recalculate points for all players
 */
export function recalculateAllPoints(
  players: Player[],
  scoringWeights: ScoringWeights
): Player[] {
  return players.map((player) => {
    const scoring = calculatePlayerPoints(player, scoringWeights);
    return {
      ...player,
      totalPoints: scoring.totalPoints,
      pointsPerGame: scoring.pointsPerGame,
    };
  });
}

/**
 * Update a single player's points
 */
export function updatePlayerPoints(
  player: Player,
  scoringWeights: ScoringWeights
): Player {
  const scoring = calculatePlayerPoints(player, scoringWeights);
  return {
    ...player,
    totalPoints: scoring.totalPoints,
    pointsPerGame: scoring.pointsPerGame,
  };
}
