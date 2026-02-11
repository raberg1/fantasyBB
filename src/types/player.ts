export const PlayerPosition = {
  C: 'C',
  '1B': '1B',
  '2B': '2B',
  '3B': '3B',
  SS: 'SS',
  OF: 'OF',
  DH: 'DH',
  INF: 'INF',
  SP: 'SP',
  RP: 'RP',
} as const;

export type PlayerPosition = typeof PlayerPosition[keyof typeof PlayerPosition];

export const PlayerType = {
  HITTER: 'HITTER',
  PITCHER: 'PITCHER',
} as const;

export type PlayerType = typeof PlayerType[keyof typeof PlayerType];

export interface HittingStats {
  G: number;      // Games
  PA: number;     // Plate Appearances
  AB: number;     // At Bats
  H: number;      // Hits
  '2B': number;   // Doubles
  '3B': number;   // Triples
  HR: number;     // Home Runs
  R: number;      // Runs
  RBI: number;    // Runs Batted In
  BB: number;     // Walks
  HBP: number;    // Hit By Pitch
  SB: number;     // Stolen Bases
  CS: number;     // Caught Stealing
  SO: number;     // Strikeouts
  SF: number;     // Sacrifice Flies
  SH: number;     // Sacrifice Hits
  AOF: number;    // Outfield Assists
  CYC: number;    // Cycles
  E: number;      // Errors
  GIDP: number;   // Grounded Into Double Play
}

export interface PitchingStats {
  G: number;      // Games
  GS: number;     // Games Started
  IP: number;     // Innings Pitched (as decimal, e.g., 180.1 = 180.333...)
  K: number;      // Strikeouts
  W: number;      // Wins
  L: number;      // Losses
  SV: number;     // Saves
  BS: number;     // Blown Saves
  CG: number;     // Complete Games
  SHO: number;    // Shutouts
  NH: number;     // No-Hitters
  PG: number;     // Perfect Games
  ER: number;     // Earned Runs
  H: number;      // Hits Allowed
  BB: number;     // Walks
  HB: number;     // Hit Batsmen
  WP: number;     // Wild Pitches
  BK: number;     // Balks
  E: number;      // Errors
}

export interface KeeperInfo {
  playerId: string;  // NEW - Which player is being kept
  teamId: string;
  round: number;
  year: 1 | 2 | 3;  // Year 1, 2, or 3 of keeper eligibility
}

export interface Player {
  id: string;
  name: string;
  team: string;              // MLB team
  positions: PlayerPosition[];
  playerType: PlayerType;
  mlbamId?: number;          // MLB Stats API ID for fetching position eligibility

  // Projected stats
  hittingStats?: HittingStats;
  pitchingStats?: PitchingStats;

  // Calculated fantasy metrics
  totalPoints: number;
  pointsPerGame: number;
  vor: number;               // Value Over Replacement
  vorRank?: number;          // Rank by VOR (1 = best)
  adp: number | null;        // Average Draft Position (optional)
  age?: number;              // Player age (optional)

  // Draft status
  isDrafted: boolean;
  draftedBy: string | null;  // Team ID
  draftRound: number | null;
  draftPick: number | null;

  // Keeper status
  isKeeper: boolean;
  keeperInfo?: KeeperInfo;
}

export interface ScoringBreakdown {
  playerId: string;
  playerType: PlayerType;

  // Detailed breakdown
  statContributions: Array<{
    stat: string;
    value: number;
    weight: number;
    points: number;
  }>;

  totalPoints: number;
  pointsPerGame: number;

  // Efficiency metrics
  efficiency: {
    abEfficiency?: number;    // Points per AB (hitters)
    ipEfficiency?: number;    // Points per IP (pitchers)
    gsEfficiency?: number;    // Points per GS (starters)
  };
}
