export type LineupPosition =
  | 'C' | '1B' | '2B' | '3B' | 'SS'
  | 'OF1' | 'OF2' | 'OF3' | 'OF4'
  | 'UTIL'
  | 'SP1' | 'SP2' | 'SP3' | 'SP4' | 'SP5'
  | 'RP1' | 'RP2'
  | 'BENCH';

export interface LineupSlot {
  position: LineupPosition;
  playerId: string | null;
  isLocked: boolean; // For keepers or locked positions
}

export interface TeamLineup {
  teamId: string;
  slots: LineupSlot[];
  lastUpdated: string;
}

export interface SeasonLimits {
  hittingGames: number;      // Current / Max: 1,620
  starterGames: number;      // Current / Max: 162 (GS for starting pitchers)
  relieverAppearances: number; // Current / Max: 140 (G-GS for relievers)
}

export interface TeamTotals {
  totalPoints: number;
  hittingGames: number;
  starterGames: number;
  relieverAppearances: number;
}
