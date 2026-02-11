import { DraftPick, DraftOrder, Team, KeeperInfo, DraftPickAssignment, Player } from '../../types';

/**
 * Initialize draft picks from custom draft order
 * (used when draft picks have been traded)
 */
export function initializeDraftPicksFromCustomOrder(
  customOrder: DraftPickAssignment[],
  teams: Team[]
): DraftPick[] {
  return customOrder.map((assignment) => ({
    round: assignment.round,
    pick: assignment.pick,
    pickInRound: assignment.pickInRound,
    teamId: assignment.teamId,
    playerId: null,
    isKeeperLocked: false,
    timestamp: null,
  }));
}

/**
 * Initialize draft picks for a straight draft
 */
export function initializeDraftPicks(
  teamCount: number,
  roundCount: number,
  teams: Team[]
): DraftPick[] {
  const picks: DraftPick[] = [];
  let overallPick = 1;

  for (let round = 1; round <= roundCount; round++) {
    // Straight draft: same order every round
    for (let pickInRound = 1; pickInRound <= teamCount; pickInRound++) {
      const team = teams[pickInRound - 1];

      picks.push({
        round,
        pick: overallPick,
        pickInRound,
        teamId: team.id,
        playerId: null,
        isKeeperLocked: false,
        timestamp: null,
      });

      overallPick++;
    }
  }

  return picks;
}

/**
 * Lock keeper picks based on keeper information
 */
export function lockKeeperPicks(picks: DraftPick[], keepers: KeeperInfo[]): DraftPick[] {
  return picks.map((pick) => {
    // Check if this pick slot has a keeper
    const keeper = keepers.find(
      (k) => k.teamId === pick.teamId && k.round === pick.round
    );

    if (keeper) {
      return {
        ...pick,
        isKeeperLocked: true,
        // Keeper will be assigned when players are loaded
      };
    }

    return pick;
  });
}

/**
 * Get current pick information
 */
export function getCurrentPickInfo(picks: DraftPick[]): {
  currentPick: DraftPick | null;
  nextPick: DraftPick | null;
  round: number;
  pickInRound: number;
} {
  const currentPick = picks.find((p) => p.playerId === null && !p.isKeeperLocked);

  if (!currentPick) {
    return {
      currentPick: null,
      nextPick: null,
      round: picks[picks.length - 1]?.round || 0,
      pickInRound: picks.length % picks.filter((p) => p.round === 1).length || 0,
    };
  }

  const currentIndex = picks.indexOf(currentPick);
  const nextPick = picks[currentIndex + 1] || null;

  return {
    currentPick,
    nextPick,
    round: currentPick.round,
    pickInRound: currentPick.pickInRound,
  };
}

/**
 * Get team's next pick
 */
export function getTeamNextPick(picks: DraftPick[], teamId: string): DraftPick | null {
  return picks.find((p) => p.teamId === teamId && p.playerId === null && !p.isKeeperLocked) || null;
}

/**
 * Get all picks for a team
 */
export function getTeamPicks(picks: DraftPick[], teamId: string): DraftPick[] {
  return picks.filter((p) => p.teamId === teamId);
}

/**
 * Get picks by round
 */
export function getPicksByRound(picks: DraftPick[], round: number): DraftPick[] {
  return picks.filter((p) => p.round === round);
}

/**
 * Check if draft is complete
 */
export function isDraftComplete(picks: DraftPick[]): boolean {
  return picks.every((p) => p.playerId !== null || p.isKeeperLocked);
}

/**
 * Get draft progress percentage
 */
export function getDraftProgress(picks: DraftPick[]): number {
  const total = picks.length;
  const completed = picks.filter((p) => p.playerId !== null || p.isKeeperLocked).length;
  return (completed / total) * 100;
}

/**
 * Get keeper investment score
 * (projected points × years of keeper eligibility remaining) / draft round cost
 */
export function calculateKeeperInvestmentScore(
  player: { totalPoints: number; keeperInfo?: KeeperInfo },
  maxKeeperYears: number = 3
): number {
  if (!player.keeperInfo) return 0;

  const yearsRemaining = maxKeeperYears - player.keeperInfo.year + 1;
  const roundCost = player.keeperInfo.round;

  if (roundCost === 0) return 0;

  return (player.totalPoints * yearsRemaining) / roundCost;
}

/**
 * Assigns keeper players to their locked draft picks
 * Matches players with keeperInfo to the corresponding locked picks
 */
export function assignKeeperPlayers(
  picks: DraftPick[],
  players: Player[]
): DraftPick[] {
  return picks.map((pick) => {
    if (!pick.isKeeperLocked) return pick;

    // Find the keeper player for this pick
    const keeperPlayer = players.find(
      (p) =>
        p.isKeeper &&
        p.keeperInfo?.teamId === pick.teamId &&
        p.keeperInfo?.round === pick.round
    );

    if (keeperPlayer) {
      return {
        ...pick,
        playerId: keeperPlayer.id,
        timestamp: new Date().toISOString(),
      };
    }

    return pick;
  });
}
