import { Player, PlayerType } from '../../types';
import { LineupPosition, LineupSlot, TeamLineup, TeamTotals } from '../../types/lineup';

/**
 * Creates an empty lineup with all 17 positions
 */
export function createEmptyLineup(teamId: string): TeamLineup {
  const positions: LineupPosition[] = [
    'C', '1B', '2B', '3B', 'SS',
    'OF1', 'OF2', 'OF3', 'OF4',
    'UTIL',
    'SP1', 'SP2', 'SP3', 'SP4', 'SP5',
    'RP1', 'RP2',
  ];

  const slots: LineupSlot[] = positions.map(position => ({
    position,
    playerId: null,
    isLocked: false,
  }));

  return {
    teamId,
    slots,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Checks if a player is eligible for a specific lineup position
 */
export function isPositionEligible(player: Player, lineupPosition: LineupPosition): boolean {
  // Bench can hold anyone
  if (lineupPosition === 'BENCH') {
    return true;
  }

  // Hitter positions
  if (['C', '1B', '2B', '3B', 'SS'].includes(lineupPosition)) {
    return player.positions.includes(lineupPosition);
  }

  // Outfield positions
  if (['OF1', 'OF2', 'OF3', 'OF4'].includes(lineupPosition)) {
    return player.positions.includes('OF');
  }

  // Utility - any hitter
  if (lineupPosition === 'UTIL') {
    return player.playerType === PlayerType.HITTER;
  }

  // Starting pitcher positions
  if (['SP1', 'SP2', 'SP3', 'SP4', 'SP5'].includes(lineupPosition)) {
    return player.positions.includes('SP');
  }

  // Relief pitcher positions
  if (['RP1', 'RP2'].includes(lineupPosition)) {
    return player.positions.includes('RP');
  }

  return false;
}

/**
 * Assigns a player to a specific lineup slot
 * Returns updated lineup
 */
export function assignPlayerToSlot(
  lineup: TeamLineup,
  playerId: string,
  slotPosition: LineupPosition
): TeamLineup {
  // Remove player from any current slot
  const slotsWithoutPlayer = lineup.slots.map(slot => ({
    ...slot,
    playerId: slot.playerId === playerId ? null : slot.playerId,
  }));

  // Assign player to new slot
  const updatedSlots = slotsWithoutPlayer.map(slot => {
    if (slot.position === slotPosition) {
      return { ...slot, playerId };
    }
    return slot;
  });

  return {
    ...lineup,
    slots: updatedSlots,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Removes a player from the lineup entirely
 */
export function removePlayerFromLineup(lineup: TeamLineup, playerId: string): TeamLineup {
  const updatedSlots = lineup.slots.map(slot => ({
    ...slot,
    playerId: slot.playerId === playerId ? null : slot.playerId,
  }));

  return {
    ...lineup,
    slots: updatedSlots,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Auto-assigns players to optimal lineup slots based on VOR
 * Prioritizes highest VOR players first
 */
export function autoAssignOptimalLineup(
  lineup: TeamLineup,
  allPlayers: Player[],
  teamId: string
): TeamLineup {
  // Get all players for this team (including keepers)
  const teamPlayers = allPlayers.filter(p =>
    p.draftedBy === teamId || (p.isKeeper && p.keeperInfo?.teamId === teamId)
  );

  // Sort by VOR descending
  const sortedPlayers = [...teamPlayers].sort((a, b) => b.vor - a.vor);

  // Start with empty lineup
  let newLineup = createEmptyLineup(teamId);

  // Define position priority (fill most restrictive positions first)
  const positionPriority: LineupPosition[] = [
    'C', '2B', 'SS', '3B', '1B',  // Infield (C is usually most scarce)
    'OF1', 'OF2', 'OF3', 'OF4',    // Outfield
    'SP1', 'SP2', 'SP3', 'SP4', 'SP5', // Starting pitchers
    'RP1', 'RP2',                  // Relief pitchers
    'UTIL',                        // Utility (most flexible)
  ];

  const assignedPlayers = new Set<string>();

  // Fill positions in priority order
  for (const position of positionPriority) {
    for (const player of sortedPlayers) {
      if (assignedPlayers.has(player.id)) continue;

      if (isPositionEligible(player, position)) {
        newLineup = assignPlayerToSlot(newLineup, player.id, position);
        assignedPlayers.add(player.id);
        break; // Move to next position
      }
    }
  }

  return newLineup;
}

/**
 * Calculates total projected points and season limits for active lineup
 */
export function calculateTeamTotals(
  lineup: TeamLineup,
  allPlayers: Player[]
): TeamTotals {
  const activeSlots = lineup.slots.filter(slot =>
    slot.position !== 'BENCH' && slot.playerId !== null
  );

  let totalPoints = 0;
  let hittingGames = 0;
  let starterGames = 0;
  let relieverAppearances = 0;

  for (const slot of activeSlots) {
    if (!slot.playerId) continue;

    const player = allPlayers.find(p => p.id === slot.playerId);
    if (!player) continue;

    totalPoints += player.totalPoints;

    // Calculate games/appearances
    if (player.playerType === PlayerType.HITTER) {
      hittingGames += player.hittingStats?.G || 0;
    } else if (player.playerType === PlayerType.PITCHER) {
      const gs = player.pitchingStats?.GS || 0;
      const g = player.pitchingStats?.G || 0;

      if (player.positions.includes('SP')) {
        starterGames += gs;
      } else if (player.positions.includes('RP')) {
        relieverAppearances += (g - gs); // Relief appearances = G - GS
      }
    }
  }

  return {
    totalPoints,
    hittingGames,
    starterGames,
    relieverAppearances,
  };
}

/**
 * Gets all players assigned to a team's lineup (including bench)
 */
export function getLineupPlayerIds(lineup: TeamLineup): string[] {
  return lineup.slots
    .filter(slot => slot.playerId !== null)
    .map(slot => slot.playerId as string);
}

/**
 * Gets players on the bench
 */
export function getBenchPlayers(
  lineup: TeamLineup,
  allPlayers: Player[],
  teamId: string
): Player[] {
  const lineupPlayerIds = getLineupPlayerIds(lineup);

  // Include both drafted players AND keepers for this team
  const teamPlayers = allPlayers.filter(p =>
    p.draftedBy === teamId || (p.isKeeper && p.keeperInfo?.teamId === teamId)
  );

  return teamPlayers.filter(p => !lineupPlayerIds.includes(p.id));
}

/**
 * Validates that a lineup is complete and legal
 */
export function validateLineup(lineup: TeamLineup, allPlayers: Player[]): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check each non-bench slot
  for (const slot of lineup.slots) {
    if (slot.position === 'BENCH') continue;

    if (!slot.playerId) {
      errors.push(`${slot.position} slot is empty`);
      continue;
    }

    const player = allPlayers.find(p => p.id === slot.playerId);
    if (!player) {
      errors.push(`${slot.position}: Player not found`);
      continue;
    }

    if (!isPositionEligible(player, slot.position)) {
      errors.push(`${slot.position}: ${player.name} is not eligible for this position`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
