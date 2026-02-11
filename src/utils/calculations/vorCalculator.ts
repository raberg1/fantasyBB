import { Player, PlayerPosition, ReplacementLevels } from '../../types';
import { PLAYERS_NEEDED_BY_POSITION, POSITION_SCARCITY_ORDER } from '../helpers/constants';

/**
 * Determine which position to use for VOR calculation
 * For multi-position players, use the scarcest position (highest value)
 */
export function determineVORPosition(player: Player): PlayerPosition {
  // For pitchers, use their primary position (SP or RP)
  if (player.positions.includes(PlayerPosition.SP)) return PlayerPosition.SP;
  if (player.positions.includes(PlayerPosition.RP)) return PlayerPosition.RP;

  // For hitters, use scarcity order: C > SS > 2B > 3B > 1B > OF
  for (const pos of POSITION_SCARCITY_ORDER) {
    if (player.positions.includes(pos)) {
      return pos;
    }
  }

  return player.positions[0];
}

/**
 * Calculate VOR for a single player
 */
export function calculateVOR(player: Player, allPlayers: Player[]): number {
  const position = determineVORPosition(player);
  const playersNeeded = PLAYERS_NEEDED_BY_POSITION[position] || 12;

  // Get all available players at this position, sorted by total points
  const positionPlayers = allPlayers
    .filter((p) => !p.isDrafted && p.positions.includes(position))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  // Replacement level = (playersNeeded + 2)th best available player
  // +2 buffer accounts for injury/volatility risk
  const replacementIndex = Math.min(playersNeeded + 2, positionPlayers.length - 1);
  const replacementPlayer = positionPlayers[replacementIndex];

  if (!replacementPlayer) {
    // If no replacement player found, return 0
    return 0;
  }

  // VOR = player's points - replacement level points
  const vor = player.totalPoints - replacementPlayer.totalPoints;

  // VOR can't be negative
  return Math.max(0, vor);
}

/**
 * Recalculate VOR for all players
 * This must be called after every draft pick to update replacement levels
 */
export function recalculateAllVOR(players: Player[]): Player[] {
  return players.map((player) => ({
    ...player,
    vor: calculateVOR(player, players),
  }));
}

/**
 * Calculate replacement levels for all positions
 * Useful for displaying positional scarcity information
 */
export function calculateReplacementLevels(players: Player[]): ReplacementLevels {
  const levels: ReplacementLevels = {};

  const positions = [
    PlayerPosition.C,
    PlayerPosition['1B'],
    PlayerPosition['2B'],
    PlayerPosition['3B'],
    PlayerPosition.SS,
    PlayerPosition.OF,
    PlayerPosition.SP,
    PlayerPosition.RP,
  ];

  positions.forEach((position) => {
    const playersNeeded = PLAYERS_NEEDED_BY_POSITION[position] || 12;

    // Get available players at this position
    const positionPlayers = players
      .filter((p) => !p.isDrafted && p.positions.includes(position))
      .sort((a, b) => b.totalPoints - a.totalPoints);

    const replacementIndex = Math.min(playersNeeded + 2, positionPlayers.length - 1);
    const replacementPlayer = positionPlayers[replacementIndex];

    // Count top-tier players (VOR > 50) still available
    const topAvailable = positionPlayers.filter((p) => {
      const vor = calculateVOR(p, players);
      return vor > 50;
    }).length;

    levels[position] = {
      playersNeeded,
      replacementPoints: replacementPlayer?.totalPoints || 0,
      replacementPPG: replacementPlayer?.pointsPerGame || 0,
      topAvailable,
    };
  });

  return levels;
}

/**
 * Rank players by VOR and assign vorRank
 */
export function rankPlayersByVOR(players: Player[]): Player[] {
  const sorted = [...players].sort((a, b) => b.vor - a.vor);

  return sorted.map((player, index) => ({
    ...player,
    vorRank: index + 1,
  }));
}

/**
 * Get top N players by VOR
 */
export function getTopPlayersByVOR(
  players: Player[],
  count: number,
  filters?: {
    positions?: PlayerPosition[];
    minVOR?: number;
    availableOnly?: boolean;
  }
): Player[] {
  let filtered = players;

  if (filters?.availableOnly) {
    filtered = filtered.filter((p) => !p.isDrafted);
  }

  if (filters?.positions && filters.positions.length > 0) {
    filtered = filtered.filter((p) =>
      p.positions.some((pos) => filters.positions!.includes(pos))
    );
  }

  if (filters?.minVOR !== undefined) {
    filtered = filtered.filter((p) => p.vor >= filters.minVOR!);
  }

  // Create a copy before sorting to avoid mutating the input array
  return [...filtered].sort((a, b) => b.vor - a.vor).slice(0, count);
}
