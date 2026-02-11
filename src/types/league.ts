import { Player, PlayerPosition } from './player';
import { KeeperInfo } from './player';

export interface ScoringWeights {
  hitting: {
    H: number;      // Default: +1
    '2B': number;   // Bonus on top of H, Default: +1
    '3B': number;   // Bonus on top of H, Default: +2
    HR: number;     // Bonus on top of H, Default: +3
    R: number;      // Default: +1
    RBI: number;    // Default: +1
    BB: number;     // Default: +1
    HBP: number;    // Default: +1
    SB: number;     // Default: +2
    CS: number;     // Default: -1
    SO: number;     // Default: -1
    SF: number;     // Default: +1
    SH: number;     // Default: +1
    AOF: number;    // Default: +1
    CYC: number;    // Default: +5
    E: number;      // Default: -1
    GIDP: number;   // Default: -1
  };
  pitching: {
    IP: number;     // Default: +3 per inning
    K: number;      // Default: +1
    W: number;      // Default: +10
    L: number;      // Default: -5
    SV: number;     // Default: +10
    BS: number;     // Default: -5
    CG: number;     // Default: +5
    SHO: number;    // Default: +10
    NH: number;     // Default: +20
    PG: number;     // Default: +30
    ER: number;     // Default: -1
    H: number;      // Default: -1 (hits allowed)
    BB: number;     // Default: -1 (walks allowed)
    HB: number;     // Default: -1 (hit batsmen)
    WP: number;     // Default: -1
    BK: number;     // Default: -1
    E: number;      // Default: -1
  };
}

export interface RosterPosition {
  position: PlayerPosition;
  count: number;
}

export interface SeasonLimits {
  hitting: {
    maxGames: number;      // Default: 1620
    maxAB: number;         // Default: 9999
  };
  pitching: {
    maxGS: number;         // Default: 162
    maxRP: number;         // Default: 140 (relief appearances)
  };
}

export interface DraftPickAssignment {
  pick: number;              // Overall pick 1-300
  teamId: string;
  round: number;             // Round 1-25
  pickInRound: number;       // Position within round (1-12)
}

export interface LeagueConfig {
  id: string;
  name: string;
  teamCount: number;         // Default: 12
  roundCount: number;        // Default: 25
  maxKeepers: number;        // Default: 6
  maxKeeperYears: number;    // Default: 3

  rosterPositions: RosterPosition[];
  scoringWeights: ScoringWeights;
  seasonLimits: SeasonLimits;

  // User's team tracking
  myTeamId?: string;         // Which team belongs to the user

  // Custom draft order (for pick trading)
  customDraftOrder?: DraftPickAssignment[];

  createdAt: string;
  updatedAt: string;
}

export interface TeamSeasonUsage {
  teamId: string;
  hitting: {
    gamesUsed: number;
    gamesRemaining: number;
    abUsed: number;
    abRemaining: number;
  };
  pitching: {
    gsUsed: number;
    gsRemaining: number;
    rpUsed: number;
    rpRemaining: number;
  };
  efficiency: {
    pointsPerGame: number;
    projectedSeasonPoints: number;
  };
}

export interface Team {
  id: string;
  name: string;
  owner: string;
  draftPosition: number;     // 1-12
  keepers: KeeperInfo[];
  roster: Player[];

  // Calculated metrics
  projectedPoints: number;
  projectedPPG: number;
  seasonUsage?: TeamSeasonUsage;
}

export interface ReplacementLevels {
  [position: string]: {
    playersNeeded: number;
    replacementPoints: number;
    replacementPPG: number;
    topAvailable: number;      // Count of top-tier still available
  };
}
