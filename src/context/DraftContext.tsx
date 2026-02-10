import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { DraftPick, DraftState, DraftAction } from '../types';
import { saveToStorage, loadFromStorage } from '../utils/helpers/localStorage';
import { STORAGE_KEYS } from '../utils/helpers/constants';
import { initializeDraftPicks, getCurrentPickInfo, isDraftComplete, getDraftProgress } from '../utils/helpers/draftHelpers';

interface DraftContextValue {
  draftState: DraftState | null;
  currentPick: DraftPick | null;
  currentRound: number;
  isComplete: boolean;
  progress: number;

  initializeDraft: (leagueId: string, teamCount: number, roundCount: number, teamIds: string[]) => void;
  draftPlayer: (playerId: string) => void;
  undoLastPick: () => void;
  updatePick: (pickNumber: number, playerId: string) => void;
  reset: () => void;
}

const DraftContext = createContext<DraftContextValue | undefined>(undefined);

export function DraftProvider({ children }: { children: ReactNode }) {
  const [draftState, setDraftState] = useState<DraftState | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = loadFromStorage<DraftState>(STORAGE_KEYS.DRAFT_STATE);
    if (saved) {
      setDraftState(saved);
    }
  }, []);

  // Auto-save to localStorage when draft state changes
  useEffect(() => {
    if (draftState) {
      saveToStorage(STORAGE_KEYS.DRAFT_STATE, draftState);
    }
  }, [draftState]);

  const initializeDraft = (
    leagueId: string,
    teamCount: number,
    roundCount: number,
    teamIds: string[]
  ) => {
    // Create teams array for initialization
    const teams = teamIds.map((id, index) => ({
      id,
      name: `Team ${index + 1}`,
      owner: '',
      draftPosition: index + 1,
      keepers: [],
      roster: [],
      projectedPoints: 0,
      projectedPPG: 0,
    }));

    const picks = initializeDraftPicks(teamCount, roundCount, teams);

    const newDraftState: DraftState = {
      leagueId,
      currentPick: 1,
      currentRound: 1,
      isComplete: false,
      picks,
      history: [],
    };

    setDraftState(newDraftState);
  };

  const draftPlayer = (playerId: string) => {
    if (!draftState) return;

    const currentPickInfo = getCurrentPickInfo(draftState.picks);
    if (!currentPickInfo.currentPick) {
      console.error('No current pick available');
      return;
    }

    const { currentPick } = currentPickInfo;

    // Update the pick
    const updatedPicks = draftState.picks.map((p) =>
      p.pick === currentPick.pick
        ? { ...p, playerId, timestamp: new Date().toISOString() }
        : p
    );

    // Add to history
    const action: DraftAction = {
      type: 'DRAFT_PLAYER',
      pick: currentPick.pick,
      playerId,
      teamId: currentPick.teamId,
      timestamp: new Date().toISOString(),
    };

    // Find next available pick
    const nextPickInfo = getCurrentPickInfo(updatedPicks);

    setDraftState({
      ...draftState,
      picks: updatedPicks,
      currentPick: nextPickInfo.currentPick?.pick || draftState.picks.length,
      currentRound: nextPickInfo.round,
      isComplete: isDraftComplete(updatedPicks),
      history: [...draftState.history, action],
    });
  };

  const undoLastPick = () => {
    if (!draftState || draftState.history.length === 0) return;

    const lastAction = draftState.history[draftState.history.length - 1];

    if (lastAction.type !== 'DRAFT_PLAYER') return;

    // Clear the pick
    const updatedPicks = draftState.picks.map((p) =>
      p.pick === lastAction.pick ? { ...p, playerId: null, timestamp: null } : p
    );

    // Remove from history
    const newHistory = draftState.history.slice(0, -1);

    // Find current pick
    const currentPickInfo = getCurrentPickInfo(updatedPicks);

    setDraftState({
      ...draftState,
      picks: updatedPicks,
      currentPick: currentPickInfo.currentPick?.pick || 1,
      currentRound: currentPickInfo.round,
      isComplete: false,
      history: newHistory,
    });
  };

  const updatePick = (pickNumber: number, playerId: string) => {
    if (!draftState) return;

    const updatedPicks = draftState.picks.map((p) =>
      p.pick === pickNumber ? { ...p, playerId, timestamp: new Date().toISOString() } : p
    );

    setDraftState({
      ...draftState,
      picks: updatedPicks,
      isComplete: isDraftComplete(updatedPicks),
    });
  };

  const reset = () => {
    setDraftState(null);
    saveToStorage(STORAGE_KEYS.DRAFT_STATE, null);
  };

  const currentPickInfo = draftState ? getCurrentPickInfo(draftState.picks) : null;

  return (
    <DraftContext.Provider
      value={{
        draftState,
        currentPick: currentPickInfo?.currentPick || null,
        currentRound: draftState?.currentRound || 0,
        isComplete: draftState?.isComplete || false,
        progress: draftState ? getDraftProgress(draftState.picks) : 0,
        initializeDraft,
        draftPlayer,
        undoLastPick,
        updatePick,
        reset,
      }}
    >
      {children}
    </DraftContext.Provider>
  );
}

export function useDraft() {
  const context = useContext(DraftContext);
  if (!context) {
    throw new Error('useDraft must be used within a DraftProvider');
  }
  return context;
}
