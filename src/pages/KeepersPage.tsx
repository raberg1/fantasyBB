import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLeague } from '../context/LeagueContext';
import { usePlayer } from '../context/PlayerContext';
import {
  generateDefaultDraftOrder,
  validateKeeperConfiguration,
} from '../utils/helpers/keeperHelpers';
import { ValidationSummary } from '../components/keepers/ValidationSummary';
import { DraftOrderTable } from '../components/keepers/DraftOrderTable';
import { TeamKeeperPanel } from '../components/keepers/TeamKeeperPanel';

export function KeepersPage() {
  const { config, teams, updateTeam, updateAllTeams, updateConfig } = useLeague();
  const { players, updatePlayer, updateAllPlayers } = usePlayer();
  const navigate = useNavigate();

  const [draftOrder, setDraftOrder] = useState(() =>
    config?.customDraftOrder ||
    generateDefaultDraftOrder(
      config?.teamCount || 12,
      config?.roundCount || 25,
      teams.map((t) => t.id)
    )
  );
  const [validationErrors, setValidationErrors] = useState(new Map());
  const [showDraftOrderTable, setShowDraftOrderTable] = useState(false);

  // Validation runs whenever keepers or draftOrder change
  useEffect(() => {
    if (config && teams.length > 0) {
      const errors = validateKeeperConfiguration(teams, draftOrder, config.maxKeepers);
      setValidationErrors(errors);
    }
  }, [teams, draftOrder, config]);

  // Debug: Log keeper state changes
  useEffect(() => {
    teams.forEach((team) => {
      if (team.keepers.length > 0) {
        const keeperPlayers = players.filter(
          (p) => p.isKeeper && p.keeperInfo?.teamId === team.id
        );
        console.log(`Team ${team.name} keeper state:`, {
          keepersArray: team.keepers,
          playersWithKeeperFlag: keeperPlayers.map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            keeperInfo: p.keeperInfo,
          })),
        });
      }
    });
  }, [teams, players]);

  const isValid = validationErrors.size === 0;

  const handleAddKeeper = (teamId: string, playerId: string, round: number) => {
    const team = teams.find((t) => t.id === teamId);
    const player = players.find((p) => p.id === playerId);

    if (!team || !player) return;

    // Check if this player is already a keeper for this team
    if (team.keepers.some((k) => k.playerId === playerId)) {
      alert(`${player.name} is already a keeper for this team!`);
      return;
    }

    // Check if this player is already a keeper for ANY team
    if (player.isKeeper) {
      alert(`${player.name} is already a keeper for another team!`);
      return;
    }

    // NEW: Check if any player with the same name is already a keeper for this team
    // This prevents adding both Ohtani (Hitter) and Ohtani (Pitcher)
    const existingKeeperWithSameName = team.keepers.find((k) => {
      const keeperPlayer = players.find((p) => p.id === k.playerId);
      return keeperPlayer && keeperPlayer.name === player.name;
    });
    if (existingKeeperWithSameName) {
      const keeperPlayer = players.find((p) => p.id === existingKeeperWithSameName.playerId);
      alert(
        `${player.name} is already a keeper for this team as a ${keeperPlayer?.type || 'player'}!\nYou cannot keep the same player twice (even if they have multiple positions like Ohtani).`
      );
      return;
    }

    // Check if this team already has a keeper in this round
    if (team.keepers.some((k) => k.round === round)) {
      alert(`This team already has a keeper in round ${round}!`);
      return;
    }

    // Update Team.keepers
    const newKeeper = {
      playerId,  // Include playerId to properly track each keeper
      teamId,
      round,
      year: 1 as 1 | 2 | 3, // Default to first year
    };

    console.log('=== ADDING KEEPER ===');
    console.log('Player being added:', { id: playerId, name: player.name, type: player.type });
    console.log('Team keepers before:', team.keepers);
    console.log('New keeper object:', newKeeper);

    updateTeam(teamId, {
      keepers: [...team.keepers, newKeeper],
    });

    // Update Player.keeperInfo and isKeeper flag
    updatePlayer(playerId, {
      isKeeper: true,
      keeperInfo: newKeeper,
    });

    console.log('Players with isKeeper flag after update:',
      players.filter(p => p.isKeeper).map(p => ({ id: p.id, name: p.name, type: p.type }))
    );
    console.log('=== END ADDING KEEPER ===');
  };

  const handleRemoveKeeper = (teamId: string, playerId: string) => {
    const team = teams.find((t) => t.id === teamId);
    const player = players.find((p) => p.id === playerId);

    if (!team || !player) return;

    // Remove from Team.keepers by playerId (more reliable than by round)
    updateTeam(teamId, {
      keepers: team.keepers.filter((k) => k.playerId !== playerId),
    });

    // Clear Player.keeperInfo
    updatePlayer(playerId, {
      isKeeper: false,
      keeperInfo: undefined,
    });
  };

  const handleClearAllKeepers = () => {
    if (!window.confirm('Clear all keepers for all teams? This cannot be undone.')) {
      return;
    }

    // Batch update all teams - clear keepers
    const teamUpdates = new Map<string, Partial<Team>>();
    teams.forEach((team) => {
      teamUpdates.set(team.id, { keepers: [] });
    });
    updateAllTeams(teamUpdates);

    // Batch update all players - clear keeper flags
    const playerUpdates = new Map<string, Partial<Player>>();
    players.forEach((player) => {
      if (player.isKeeper) {
        playerUpdates.set(player.id, {
          isKeeper: false,
          keeperInfo: undefined,
        });
      }
    });
    updateAllPlayers(playerUpdates);
  };

  const handleSyncKeepers = () => {
    // Synchronize team.keepers with player keeper flags
    // This fixes any mismatches caused by legacy data or errors
    // Also deduplicates players with the same name (like Ohtani)

    const teamUpdates = new Map<string, Partial<Team>>();
    const playerUpdates = new Map<string, Partial<Player>>();

    teams.forEach((team) => {
      // Find all players marked as keepers for this team
      const keeperPlayers = players.filter(
        (p) => p.isKeeper && p.keeperInfo?.teamId === team.id
      );

      // Deduplicate by player name - keep only the first occurrence of each name
      const seenNames = new Set<string>();
      const uniqueKeeperPlayers = keeperPlayers.filter((p) => {
        if (seenNames.has(p.name)) {
          // This is a duplicate name - mark it as not a keeper
          playerUpdates.set(p.id, {
            isKeeper: false,
            keeperInfo: undefined,
          });
          return false;
        }
        seenNames.add(p.name);
        return true;
      });

      // Rebuild team.keepers array from deduplicated player data
      const syncedKeepers = uniqueKeeperPlayers
        .filter((p) => p.keeperInfo) // Ensure keeperInfo exists
        .map((p) => ({
          playerId: p.id,
          teamId: p.keeperInfo!.teamId,
          round: p.keeperInfo!.round,
          year: p.keeperInfo!.year,
        }));

      // Collect update for this team
      teamUpdates.set(team.id, { keepers: syncedKeepers });
    });

    // Apply all updates at once
    updateAllTeams(teamUpdates);
    if (playerUpdates.size > 0) {
      updateAllPlayers(playerUpdates);
    }

    const duplicatesRemoved = playerUpdates.size;
    alert(
      `Keeper data synchronized! ${duplicatesRemoved > 0 ? `Removed ${duplicatesRemoved} duplicate keeper(s).` : 'All mismatches have been fixed.'}`
    );
  };

  const handleDiagnose = () => {
    // Find duplicate player names
    const nameMap = new Map<string, Player[]>();
    players.forEach((p) => {
      const existing = nameMap.get(p.name) || [];
      nameMap.set(p.name, [...existing, p]);
    });

    const duplicates = Array.from(nameMap.entries())
      .filter(([_, playerList]) => playerList.length > 1)
      .map(([name, playerList]) => ({
        name,
        count: playerList.length,
        players: playerList.map((p) => ({
          id: p.id,
          type: p.type,
          isKeeper: p.isKeeper,
          keeperTeam: p.keeperInfo?.teamId,
        })),
      }));

    console.log('Duplicate Players:', duplicates);
    console.log('All Keeper Players:', players.filter((p) => p.isKeeper));
    console.log('Team Keepers:', teams.map((t) => ({ team: t.name, keepers: t.keepers })));

    alert(
      `Found ${duplicates.length} players with duplicate names.\nCheck console for details.`
    );
  };

  const handleContinueToDraft = () => {
    // Save draft order to config
    updateConfig({ customDraftOrder: draftOrder });
    navigate('/draft');
  };

  const handleResetDraftOrder = () => {
    if (config) {
      setDraftOrder(
        generateDefaultDraftOrder(
          config.teamCount,
          config.roundCount,
          teams.map((t) => t.id)
        )
      );
    }
  };

  if (!config || teams.length === 0) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Please complete league setup first.</p>
        </div>
      </div>
    );
  }

  if (players.length === 0) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Please import players first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Keeper & Draft Order Management</h1>
        <p className="text-gray-600">
          Assign keepers to teams and customize draft pick order
        </p>
      </div>

      {/* Validation Status Header */}
      <ValidationSummary errors={validationErrors} teams={teams} />

      {/* Draft Order Table (collapsible) */}
      <div className="card">
        <button
          onClick={() => setShowDraftOrderTable(!showDraftOrderTable)}
          className="w-full flex justify-between items-center text-left"
        >
          <h2 className="text-xl font-bold">
            Draft Order {showDraftOrderTable ? '▼' : '►'}
          </h2>
          <span className="text-sm text-gray-600">
            {draftOrder.length} picks
          </span>
        </button>

        {showDraftOrderTable && (
          <div className="mt-4">
            <DraftOrderTable
              draftOrder={draftOrder}
              teams={teams}
              onChange={setDraftOrder}
              onReset={handleResetDraftOrder}
            />
          </div>
        )}
      </div>

      {/* Keeper Assignment Panels (one per team) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">Keeper Assignments</h2>
          <div className="flex gap-2">
            <button
              onClick={handleDiagnose}
              className="px-4 py-2 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
              title="Check for duplicate players and debug keeper issues"
            >
              🔍 Diagnose
            </button>
            <button
              onClick={handleSyncKeepers}
              className="px-4 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
              title="Fix any mismatches between keeper counts and displayed keepers"
            >
              Sync Keepers
            </button>
            <button
              onClick={handleClearAllKeepers}
              className="px-4 py-2 text-sm bg-red-500 text-white rounded hover:bg-red-600"
            >
              Clear All Keepers
            </button>
          </div>
        </div>
        {teams.map((team) => (
          <TeamKeeperPanel
            key={team.id}
            team={team}
            players={players}
            draftOrder={draftOrder}
            maxKeepers={config.maxKeepers}
            onAddKeeper={handleAddKeeper}
            onRemoveKeeper={handleRemoveKeeper}
          />
        ))}
      </div>

      {/* Navigation */}
      <div className="flex justify-between sticky bottom-4 bg-white border border-gray-200 rounded-lg p-4 shadow-lg">
        <button
          onClick={() => navigate('/import')}
          className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
        >
          ← Back to Import
        </button>
        <button
          onClick={handleContinueToDraft}
          disabled={!isValid}
          className={`px-6 py-2 rounded font-medium ${
            isValid
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
          title={!isValid ? 'Fix validation errors before continuing' : ''}
        >
          Continue to Draft →
        </button>
      </div>
    </div>
  );
}
