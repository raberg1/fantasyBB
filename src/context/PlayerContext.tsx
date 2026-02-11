import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { Player, ScoringWeights } from '../types';
import { saveToStorage, loadFromStorage } from '../utils/helpers/localStorage';
import { STORAGE_KEYS } from '../utils/helpers/constants';
import { recalculateAllVOR, rankPlayersByVOR } from '../utils/calculations/vorCalculator';
import { recalculateAllPoints } from '../utils/scoring/scoringEngine';

interface PlayerContextValue {
  players: Player[];
  setPlayers: (players: Player[]) => void;
  addPlayers: (newPlayers: Player[]) => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
  updateAllPlayers: (updatesMap: Map<string, Partial<Player>>) => void;
  recalculateVOR: () => void;
  recalculateScores: (scoringWeights: ScoringWeights) => void;
  draftPlayer: (playerId: string, teamId: string, round: number, pick: number) => void;
  undraftPlayer: (playerId: string) => void;
  getAvailablePlayers: () => Player[];
  getPlayerById: (playerId: string) => Player | undefined;
  reset: () => void;
}

const PlayerContext = createContext<PlayerContextValue | undefined>(undefined);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [players, setPlayersState] = useState<Player[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    const savedPlayers = loadFromStorage<Player[]>(STORAGE_KEYS.PLAYERS);
    if (savedPlayers) {
      setPlayersState(savedPlayers);
    }
  }, []);

  // Auto-save to localStorage when players change
  useEffect(() => {
    if (players.length > 0) {
      saveToStorage(STORAGE_KEYS.PLAYERS, players);
    }
  }, [players]);

  const setPlayers = (newPlayers: Player[]) => {
    setPlayersState(newPlayers);
  };

  const addPlayers = (newPlayers: Player[]) => {
    setPlayersState([...players, ...newPlayers]);
  };

  const updatePlayer = (playerId: string, updates: Partial<Player>) => {
    setPlayersState(
      players.map((p) => (p.id === playerId ? { ...p, ...updates } : p))
    );
  };

  const updateAllPlayers = (updatesMap: Map<string, Partial<Player>>) => {
    setPlayersState(players.map((p) => {
      const updates = updatesMap.get(p.id);
      return updates ? { ...p, ...updates } : p;
    }));
  };

  const recalculateVOR = () => {
    const withVOR = recalculateAllVOR(players);
    const ranked = rankPlayersByVOR(withVOR);
    setPlayersState(ranked);
  };

  const recalculateScores = (scoringWeights: ScoringWeights) => {
    const withNewScores = recalculateAllPoints(players, scoringWeights);
    setPlayersState(withNewScores);
  };

  const draftPlayer = (playerId: string, teamId: string, round: number, pick: number) => {
    updatePlayer(playerId, {
      isDrafted: true,
      draftedBy: teamId,
      draftRound: round,
      draftPick: pick,
    });

    // Recalculate VOR after draft pick
    setTimeout(() => recalculateVOR(), 0);
  };

  const undraftPlayer = (playerId: string) => {
    updatePlayer(playerId, {
      isDrafted: false,
      draftedBy: null,
      draftRound: null,
      draftPick: null,
    });

    // Recalculate VOR after undraft
    setTimeout(() => recalculateVOR(), 0);
  };

  const getAvailablePlayers = () => {
    return players.filter((p) => !p.isDrafted && !p.isKeeper);
  };

  const getPlayerById = (playerId: string) => {
    return players.find((p) => p.id === playerId);
  };

  const reset = () => {
    setPlayersState([]);
    saveToStorage(STORAGE_KEYS.PLAYERS, null);
  };

  return (
    <PlayerContext.Provider
      value={{
        players,
        setPlayers,
        addPlayers,
        updatePlayer,
        updateAllPlayers,
        recalculateVOR,
        recalculateScores,
        draftPlayer,
        undraftPlayer,
        getAvailablePlayers,
        getPlayerById,
        reset,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
