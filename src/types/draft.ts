export interface DraftPick {
  round: number;
  pick: number;              // Overall pick number (1-300 for 12x25)
  pickInRound: number;       // Pick within the round (1-12)
  teamId: string;
  playerId: string | null;   // null if not yet picked
  isKeeperLocked: boolean;   // true if this slot is locked by a keeper
  timestamp: string | null;  // When the pick was made
}

export interface DraftState {
  leagueId: string;
  currentPick: number;       // Current overall pick number
  currentRound: number;
  isComplete: boolean;
  picks: DraftPick[];
  history: DraftAction[];    // For undo functionality
}

export interface DraftAction {
  type: 'DRAFT_PLAYER' | 'UNDO_PICK';
  pick: number;
  playerId: string;
  teamId: string;
  timestamp: string;
}

export type DraftOrder = 'straight' | 'snake';
