import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { LeagueConfig, Team, ScoringWeights, SeasonLimits } from '../types';
import { saveToStorage, loadFromStorage } from '../utils/helpers/localStorage';
import { STORAGE_KEYS, DEFAULT_SCORING_WEIGHTS, DEFAULT_SEASON_LIMITS, DEFAULT_ROSTER_POSITIONS, DEFAULT_TEAM_COUNT, DEFAULT_ROUND_COUNT, MAX_KEEPERS, MAX_KEEPER_YEARS } from '../utils/helpers/constants';

interface LeagueContextValue {
  config: LeagueConfig | null;
  teams: Team[];
  createLeague: (name: string, teamCount?: number) => void;
  updateConfig: (updates: Partial<LeagueConfig>) => void;
  updateScoringWeights: (weights: ScoringWeights) => void;
  updateSeasonLimits: (limits: SeasonLimits) => void;
  addTeam: (team: Omit<Team, 'id' | 'roster' | 'projectedPoints' | 'projectedPPG'>) => void;
  updateTeam: (teamId: string, updates: Partial<Team>) => void;
  updateAllTeams: (updatesMap: Map<string, Partial<Team>>) => void;
  removeTeam: (teamId: string) => void;
  reset: () => void;
  saveToStorage: () => void;
}

const LeagueContext = createContext<LeagueContextValue | undefined>(undefined);

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<LeagueConfig | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    const savedConfig = loadFromStorage<LeagueConfig>(STORAGE_KEYS.LEAGUE_CONFIG);
    const savedTeams = loadFromStorage<Team[]>(STORAGE_KEYS.TEAMS);

    if (savedConfig) setConfig(savedConfig);
    if (savedTeams) setTeams(savedTeams);
  }, []);

  // Auto-save to localStorage when config or teams change
  useEffect(() => {
    if (config) {
      saveToStorage(STORAGE_KEYS.LEAGUE_CONFIG, config);
    }
  }, [config]);

  useEffect(() => {
    if (teams.length > 0) {
      saveToStorage(STORAGE_KEYS.TEAMS, teams);
    }
  }, [teams]);

  const createLeague = (name: string, teamCount: number = DEFAULT_TEAM_COUNT) => {
    const newConfig: LeagueConfig = {
      id: `league_${Date.now()}`,
      name,
      teamCount,
      roundCount: DEFAULT_ROUND_COUNT,
      maxKeepers: MAX_KEEPERS,
      maxKeeperYears: MAX_KEEPER_YEARS,
      rosterPositions: DEFAULT_ROSTER_POSITIONS,
      scoringWeights: DEFAULT_SCORING_WEIGHTS,
      seasonLimits: DEFAULT_SEASON_LIMITS,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setConfig(newConfig);

    // Create default teams
    const newTeams: Team[] = [];
    for (let i = 1; i <= teamCount; i++) {
      newTeams.push({
        id: `team_${i}`,
        name: `Team ${i}`,
        owner: `Owner ${i}`,
        draftPosition: i,
        keepers: [],
        roster: [],
        projectedPoints: 0,
        projectedPPG: 0,
      });
    }
    setTeams(newTeams);
  };

  const updateConfig = (updates: Partial<LeagueConfig>) => {
    if (!config) return;
    setConfig({
      ...config,
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateScoringWeights = (weights: ScoringWeights) => {
    if (!config) return;
    setConfig({
      ...config,
      scoringWeights: weights,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateSeasonLimits = (limits: SeasonLimits) => {
    if (!config) return;
    setConfig({
      ...config,
      seasonLimits: limits,
      updatedAt: new Date().toISOString(),
    });
  };

  const addTeam = (team: Omit<Team, 'id' | 'roster' | 'projectedPoints' | 'projectedPPG'>) => {
    const newTeam: Team = {
      ...team,
      id: `team_${Date.now()}`,
      roster: [],
      projectedPoints: 0,
      projectedPPG: 0,
    };
    setTeams([...teams, newTeam]);
  };

  const updateTeam = (teamId: string, updates: Partial<Team>) => {
    setTeams(teams.map((t) => (t.id === teamId ? { ...t, ...updates } : t)));
  };

  const updateAllTeams = (updatesMap: Map<string, Partial<Team>>) => {
    setTeams(teams.map((t) => {
      const updates = updatesMap.get(t.id);
      return updates ? { ...t, ...updates } : t;
    }));
  };

  const removeTeam = (teamId: string) => {
    setTeams(teams.filter((t) => t.id !== teamId));
  };

  const reset = () => {
    setConfig(null);
    setTeams([]);
    saveToStorage(STORAGE_KEYS.LEAGUE_CONFIG, null);
    saveToStorage(STORAGE_KEYS.TEAMS, null);
  };

  const save = () => {
    if (config) saveToStorage(STORAGE_KEYS.LEAGUE_CONFIG, config);
    if (teams.length > 0) saveToStorage(STORAGE_KEYS.TEAMS, teams);
  };

  return (
    <LeagueContext.Provider
      value={{
        config,
        teams,
        createLeague,
        updateConfig,
        updateScoringWeights,
        updateSeasonLimits,
        addTeam,
        updateTeam,
        updateAllTeams,
        removeTeam,
        reset,
        saveToStorage: save,
      }}
    >
      {children}
    </LeagueContext.Provider>
  );
}

export function useLeague() {
  const context = useContext(LeagueContext);
  if (!context) {
    throw new Error('useLeague must be used within a LeagueProvider');
  }
  return context;
}
