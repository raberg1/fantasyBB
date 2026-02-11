/**
 * Keeper management helper functions
 */

import { Team, DraftPickAssignment } from '../../types/league';
import { Player, KeeperInfo } from '../../types/player';

export interface KeeperValidationError {
  teamId: string;
  errors: string[];
}

/**
 * Generates default straight draft order
 * (1st pick picks 1st in every round, not snake)
 */
export function generateDefaultDraftOrder(
  teamCount: number,
  roundCount: number,
  teamIds: string[]
): DraftPickAssignment[] {
  const picks: DraftPickAssignment[] = [];
  let overallPick = 1;

  for (let round = 1; round <= roundCount; round++) {
    for (let pickInRound = 1; pickInRound <= teamCount; pickInRound++) {
      const teamIndex = pickInRound - 1;
      picks.push({
        pick: overallPick,
        teamId: teamIds[teamIndex],
        round,
        pickInRound,
      });
      overallPick++;
    }
  }

  return picks;
}

/**
 * Validates keeper configuration for all teams
 * Returns map of teamId to validation errors
 */
export function validateKeeperConfiguration(
  teams: Team[],
  draftOrder: DraftPickAssignment[],
  maxKeepers: number
): Map<string, string[]> {
  const errors = new Map<string, string[]>();

  teams.forEach((team) => {
    const teamErrors: string[] = [];

    // Count total picks for this team
    const teamPickCount = draftOrder.filter((p) => p.teamId === team.id).length;

    // Check: Team must have exactly 25 total picks (or roundCount * 1)
    const expectedPicks = 25; // This should ideally come from config.roundCount
    if (teamPickCount !== expectedPicks) {
      teamErrors.push(
        `Team has ${teamPickCount} picks, but needs exactly ${expectedPicks} picks`
      );
    }

    // Check: Keeper count ≤ maxKeepers
    if (team.keepers.length > maxKeepers) {
      teamErrors.push(
        `Team has ${team.keepers.length} keepers, maximum is ${maxKeepers}`
      );
    }

    // Check: For each keeper, team must have a pick in that round
    team.keepers.forEach((keeper) => {
      const hasPickInRound = draftOrder.some(
        (p) => p.teamId === team.id && p.round === keeper.round
      );
      if (!hasPickInRound) {
        teamErrors.push(
          `Team has keeper in round ${keeper.round} but no pick in that round`
        );
      }
    });

    // Check: No duplicate keepers in same round
    const roundCounts = new Map<number, number>();
    team.keepers.forEach((keeper) => {
      const count = roundCounts.get(keeper.round) || 0;
      roundCounts.set(keeper.round, count + 1);
    });
    roundCounts.forEach((count, round) => {
      if (count > 1) {
        teamErrors.push(`Team has ${count} keepers in round ${round}`);
      }
    });

    if (teamErrors.length > 0) {
      errors.set(team.id, teamErrors);
    }
  });

  return errors;
}

/**
 * Returns true if keeper configuration is valid for all teams
 */
export function isKeeperConfigurationValid(
  teams: Team[],
  draftOrder: DraftPickAssignment[],
  maxKeepers: number
): boolean {
  const errors = validateKeeperConfiguration(teams, draftOrder, maxKeepers);
  return errors.size === 0;
}

/**
 * Calculates how many picks a team has remaining after keepers
 */
export function calculatePicksRemaining(
  team: Team,
  draftOrder: DraftPickAssignment[]
): { total: number; remaining: number; keepers: number } {
  const totalPicks = draftOrder.filter((p) => p.teamId === team.id).length;
  const keeperCount = team.keepers.length;
  const remainingPicks = totalPicks - keeperCount;

  return {
    total: totalPicks,
    remaining: remainingPicks,
    keepers: keeperCount,
  };
}

/**
 * Filters players to show only those not already kept by any team
 */
export function getAvailablePlayersForKeeper(
  players: Player[],
  existingKeepers: KeeperInfo[]
): Player[] {
  const keptPlayerIds = new Set(
    existingKeepers.map((k) => k.playerId)
  );

  return players.filter((p) => !p.isKeeper && !keptPlayerIds.has(p.id));
}

/**
 * Finds keeper player by round for a specific team
 */
export function getKeeperForRound(
  team: Team,
  round: number
): KeeperInfo | undefined {
  return team.keepers.find((k) => k.round === round);
}
