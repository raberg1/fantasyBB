import { ScoringWeights, SeasonLimits, RosterPosition, PlayerPosition } from '../../types';

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  hitting: {
    H: 1,
    '2B': 1,     // Bonus on top of H
    '3B': 2,     // Bonus on top of H
    HR: 3,       // Bonus on top of H
    R: 1,
    RBI: 1,
    BB: 1,
    HBP: 1,
    SB: 2,
    CS: -1,
    SO: -1,
    SF: 1,
    SH: 1,
    AOF: 1,
    CYC: 5,
    E: -1,
    GIDP: -1,
  },
  pitching: {
    IP: 3,       // Per inning
    K: 1,
    W: 10,
    L: -5,
    SV: 10,
    BS: -5,
    CG: 5,
    SHO: 10,
    NH: 20,
    PG: 30,
    ER: -1,
    H: -1,       // Hits allowed
    BB: -1,      // Walks allowed
    HB: -1,      // Hit batsmen
    WP: -1,
    BK: -1,
    E: -1,
  },
};

export const DEFAULT_SEASON_LIMITS: SeasonLimits = {
  hitting: {
    maxGames: 1620,
    maxAB: 9999,
  },
  pitching: {
    maxGS: 162,
    maxRP: 140,
  },
};

export const DEFAULT_ROSTER_POSITIONS: RosterPosition[] = [
  { position: PlayerPosition.C, count: 2 },
  { position: PlayerPosition['1B'], count: 1 },
  { position: PlayerPosition['2B'], count: 1 },
  { position: PlayerPosition['3B'], count: 1 },
  { position: PlayerPosition.SS, count: 1 },
  { position: PlayerPosition.INF, count: 1 },  // DH-only players slot here
  { position: PlayerPosition.OF, count: 4 },
  { position: PlayerPosition.SP, count: 5 },
  { position: PlayerPosition.RP, count: 2 },
  // Bench calculated as: 25 total - sum of above = 7
  // But we have 2 C, so bench = 5 to make total 25
];

export const PLAYERS_NEEDED_BY_POSITION = {
  [PlayerPosition.C]: 24,      // 12 teams × 2 C
  [PlayerPosition['1B']]: 12,  // 12 teams × 1
  [PlayerPosition['2B']]: 12,
  [PlayerPosition['3B']]: 12,
  [PlayerPosition.SS]: 12,
  [PlayerPosition.INF]: 12,
  [PlayerPosition.OF]: 60,     // 12 teams × 5 OF (4 OF + 1 UTIL counted here)
  [PlayerPosition.SP]: 60,     // 12 teams × 5 SP
  [PlayerPosition.RP]: 24,     // 12 teams × 2 RP
  [PlayerPosition.DH]: 12,     // Flex utility slot
};

// Position scarcity order (for multi-position eligibility VOR calculation)
export const POSITION_SCARCITY_ORDER = [
  PlayerPosition.C,
  PlayerPosition.SS,
  PlayerPosition['2B'],
  PlayerPosition['3B'],
  PlayerPosition['1B'],
  PlayerPosition.OF,
  PlayerPosition.INF,
  PlayerPosition.DH,
];

export const STORAGE_KEYS = {
  LEAGUE_CONFIG: 'fantasyBB_leagueConfig',
  PLAYERS: 'fantasyBB_players',
  DRAFT_STATE: 'fantasyBB_draftState',
  TEAMS: 'fantasyBB_teams',
  LINEUPS: 'fantasyBB_lineups',
  QUEUE: 'fantasyBB_queue',
  VERSION: 'fantasyBB_version',
};

export const APP_VERSION = '1.0.0';

export const DEFAULT_TEAM_COUNT = 12;
export const DEFAULT_ROUND_COUNT = 25;
export const MAX_KEEPERS = 6;
export const MAX_KEEPER_YEARS = 3;
