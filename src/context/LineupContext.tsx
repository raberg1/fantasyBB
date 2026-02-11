import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Player } from '../types';
import { TeamLineup, LineupPosition, TeamTotals } from '../types/lineup';
import { saveToStorage, loadFromStorage } from '../utils/helpers/localStorage';
import { STORAGE_KEYS } from '../utils/helpers/constants';
import {
  createEmptyLineup,
  assignPlayerToSlot,
  removePlayerFromLineup,
  autoAssignOptimalLineup,
  calculateTeamTotals,
  getBenchPlayers,
  validateLineup,
} from '../utils/helpers/lineupHelpers';

interface LineupContextValue {
  lineups: Map<string, TeamLineup>;
  getLineup: (teamId: string) => TeamLineup;
  assignPlayer: (teamId: string, playerId: string, position: LineupPosition) => void;
  removePlayer: (teamId: string, playerId: string) => void;
  autoAssign: (teamId: string, allPlayers: Player[]) => void;
  calculateTotals: (teamId: string, allPlayers: Player[]) => TeamTotals;
  getBench: (teamId: string, allPlayers: Player[]) => Player[];
  validate: (teamId: string, allPlayers: Player[]) => { isValid: boolean; errors: string[] };
  reset: () => void;
}

const LineupContext = createContext<LineupContextValue | undefined>(undefined);

export function LineupProvider({ children }: { children: ReactNode }) {
  const [lineups, setLineups] = useState<Map<string, TeamLineup>>(new Map());

  // Load from localStorage on mount
  useEffect(() => {
    const saved = loadFromStorage<TeamLineup[]>(STORAGE_KEYS.LINEUPS);
    if (saved && Array.isArray(saved)) {
      const lineupMap = new Map<string, TeamLineup>();
      saved.forEach(lineup => {
        lineupMap.set(lineup.teamId, lineup);
      });
      setLineups(lineupMap);
    }
  }, []);

  // Auto-save to localStorage when lineups change
  useEffect(() => {
    if (lineups.size > 0) {
      const lineupsArray = Array.from(lineups.values());
      saveToStorage(STORAGE_KEYS.LINEUPS, lineupsArray);
    }
  }, [lineups]);

  const getLineup = (teamId: string): TeamLineup => {
    const existing = lineups.get(teamId);
    if (existing) {
      return existing;
    }
    // Return empty lineup if not found
    return createEmptyLineup(teamId);
  };

  const assignPlayer = (teamId: string, playerId: string, position: LineupPosition) => {
    const currentLineup = getLineup(teamId);
    const updatedLineup = assignPlayerToSlot(currentLineup, playerId, position);

    const newLineups = new Map(lineups);
    newLineups.set(teamId, updatedLineup);
    setLineups(newLineups);
  };

  const removePlayer = (teamId: string, playerId: string) => {
    const currentLineup = getLineup(teamId);
    const updatedLineup = removePlayerFromLineup(currentLineup, playerId);

    const newLineups = new Map(lineups);
    newLineups.set(teamId, updatedLineup);
    setLineups(newLineups);
  };

  const autoAssign = (teamId: string, allPlayers: Player[]) => {
    const currentLineup = getLineup(teamId);
    const optimizedLineup = autoAssignOptimalLineup(currentLineup, allPlayers, teamId);

    const newLineups = new Map(lineups);
    newLineups.set(teamId, optimizedLineup);
    setLineups(newLineups);
  };

  const calculateTotals = (teamId: string, allPlayers: Player[]): TeamTotals => {
    const lineup = getLineup(teamId);
    return calculateTeamTotals(lineup, allPlayers);
  };

  const getBench = (teamId: string, allPlayers: Player[]): Player[] => {
    const lineup = getLineup(teamId);
    return getBenchPlayers(lineup, allPlayers, teamId);
  };

  const validate = (teamId: string, allPlayers: Player[]) => {
    const lineup = getLineup(teamId);
    return validateLineup(lineup, allPlayers);
  };

  const reset = () => {
    setLineups(new Map());
    saveToStorage(STORAGE_KEYS.LINEUPS, null);
  };

  return (
    <LineupContext.Provider
      value={{
        lineups,
        getLineup,
        assignPlayer,
        removePlayer,
        autoAssign,
        calculateTotals,
        getBench,
        validate,
        reset,
      }}
    >
      {children}
    </LineupContext.Provider>
  );
}

export function useLineup() {
  const context = useContext(LineupContext);
  if (!context) {
    throw new Error('useLineup must be used within a LineupProvider');
  }
  return context;
}
