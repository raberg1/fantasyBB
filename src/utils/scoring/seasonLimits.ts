import { Team, TeamSeasonUsage, SeasonLimits, PlayerType } from '../../types';

/**
 * Calculate season usage for a team based on their roster
 */
export function calculateTeamSeasonUsage(
  team: Team,
  limits: SeasonLimits
): TeamSeasonUsage {
  const hitters = team.roster.filter((p) => p.playerType === PlayerType.HITTER);
  const pitchers = team.roster.filter((p) => p.playerType === PlayerType.PITCHER);

  // Calculate hitting usage
  const hittingGames = hitters.reduce((sum, p) => sum + (p.hittingStats?.G || 0), 0);
  const hittingAB = hitters.reduce((sum, p) => sum + (p.hittingStats?.AB || 0), 0);

  // Calculate pitching usage
  const pitchingGS = pitchers.reduce((sum, p) => sum + (p.pitchingStats?.GS || 0), 0);

  // RP appearances = games pitched by relievers (pitchers with GS = 0)
  const relievers = pitchers.filter((p) => (p.pitchingStats?.GS || 0) === 0);
  const pitchingRP = relievers.reduce((sum, p) => sum + (p.pitchingStats?.G || 0), 0);

  // Calculate efficiency
  const totalPoints = team.roster.reduce((sum, p) => sum + p.totalPoints, 0);
  const totalGames = hittingGames + pitchers.reduce((sum, p) => sum + (p.pitchingStats?.G || 0), 0);
  const ppg = totalGames > 0 ? totalPoints / totalGames : 0;

  // Project season points based on hitting games limit (most constraining)
  const projectedSeasonPoints = limits.hitting.maxGames > 0 ? ppg * limits.hitting.maxGames : totalPoints;

  return {
    teamId: team.id,
    hitting: {
      gamesUsed: hittingGames,
      gamesRemaining: limits.hitting.maxGames - hittingGames,
      abUsed: hittingAB,
      abRemaining: limits.hitting.maxAB - hittingAB,
    },
    pitching: {
      gsUsed: pitchingGS,
      gsRemaining: limits.pitching.maxGS - pitchingGS,
      rpUsed: pitchingRP,
      rpRemaining: limits.pitching.maxRP - pitchingRP,
    },
    efficiency: {
      pointsPerGame: ppg,
      projectedSeasonPoints,
    },
  };
}

/**
 * Check if a team is approaching or over season limits
 */
export function checkSeasonLimitWarnings(usage: TeamSeasonUsage): {
  warnings: string[];
  isOverLimit: boolean;
} {
  const warnings: string[] = [];
  let isOverLimit = false;

  // Check hitting games (most important limit)
  if (usage.hitting.gamesRemaining < 0) {
    warnings.push(`Over hitting games limit by ${Math.abs(usage.hitting.gamesRemaining)} games`);
    isOverLimit = true;
  } else if (usage.hitting.gamesRemaining < 100) {
    warnings.push(`Only ${usage.hitting.gamesRemaining} hitting games remaining`);
  }

  // Check AB limit
  if (usage.hitting.abRemaining < 0) {
    warnings.push(`Over AB limit by ${Math.abs(usage.hitting.abRemaining)} ABs`);
    isOverLimit = true;
  }

  // Check GS limit
  if (usage.pitching.gsRemaining < 0) {
    warnings.push(`Over GS limit by ${Math.abs(usage.pitching.gsRemaining)} starts`);
    isOverLimit = true;
  } else if (usage.pitching.gsRemaining < 10) {
    warnings.push(`Only ${usage.pitching.gsRemaining} starts remaining`);
  }

  // Check RP limit
  if (usage.pitching.rpRemaining < 0) {
    warnings.push(`Over RP limit by ${Math.abs(usage.pitching.rpRemaining)} appearances`);
    isOverLimit = true;
  } else if (usage.pitching.rpRemaining < 10) {
    warnings.push(`Only ${usage.pitching.rpRemaining} RP appearances remaining`);
  }

  return { warnings, isOverLimit };
}
