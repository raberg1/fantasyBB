import Papa from 'papaparse';
import {
  Player,
  PlayerType,
  PlayerPosition,
  HittingStats,
  PitchingStats,
  ScoringWeights,
} from '../../types';
import { calculatePlayerPoints } from '../scoring/scoringEngine';

/**
 * Parse positions string (comma or slash separated) into array
 */
function parsePositions(posString: string | undefined): PlayerPosition[] {
  if (!posString) return [];

  return posString
    .split(/[,/\s]+/)
    .map((p) => p.trim().toUpperCase())
    .filter((p) => p in PlayerPosition)
    .map((p) => p as PlayerPosition);
}

/**
 * Safely get numeric value from CSV row
 */
function getNumber(row: any, key: string, defaultValue: number = 0): number {
  const value = row[key];
  if (value === null || value === undefined || value === '') {
    return defaultValue;
  }
  const parsed = typeof value === 'number' ? value : parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Extract hitting stats from CSV row
 */
function extractHittingStats(row: any): HittingStats {
  return {
    G: getNumber(row, 'G'),
    PA: getNumber(row, 'PA'),
    AB: getNumber(row, 'AB'),
    H: getNumber(row, 'H'),
    '2B': getNumber(row, '2B'),
    '3B': getNumber(row, '3B'),
    HR: getNumber(row, 'HR'),
    R: getNumber(row, 'R'),
    RBI: getNumber(row, 'RBI'),
    BB: getNumber(row, 'BB'),
    HBP: getNumber(row, 'HBP'),
    SB: getNumber(row, 'SB'),
    CS: getNumber(row, 'CS'),
    SO: getNumber(row, 'SO'),
    SF: getNumber(row, 'SF'),
    SH: getNumber(row, 'SH'),
    AOF: 0, // Not in standard projections
    CYC: 0, // Not in standard projections
    E: 0, // Not in standard projections
    GIDP: getNumber(row, 'GDP'), // GDP = GIDP in FanGraphs
  };
}

/**
 * Extract pitching stats from CSV row
 */
function extractPitchingStats(row: any): PitchingStats {
  return {
    G: getNumber(row, 'G'),
    GS: getNumber(row, 'GS'),
    IP: getNumber(row, 'IP'),
    K: getNumber(row, 'SO'), // SO = K in pitcher projections
    W: getNumber(row, 'W'),
    L: getNumber(row, 'L'),
    SV: getNumber(row, 'SV'),
    BS: getNumber(row, 'BS'),
    CG: 0, // Not commonly in projections
    SHO: 0, // Not commonly in projections
    NH: 0, // Not in projections
    PG: 0, // Not in projections
    ER: getNumber(row, 'ER'),
    H: getNumber(row, 'H'),
    BB: getNumber(row, 'BB'),
    HB: getNumber(row, 'HBP'),
    WP: 0, // Not commonly in projections
    BK: 0, // Not commonly in projections
    E: 0, // Not commonly in projections
  };
}

/**
 * Determine player positions based on stats
 * For hitters without position data, we'll need to assign manually or from another source
 */
function inferPositions(row: any, playerType: PlayerType): PlayerPosition[] {
  // If there's a Pos or Position column, use it
  const posCol = row.Pos || row.Position || row.pos || row.position;
  if (posCol) {
    return parsePositions(posCol);
  }

  // For pitchers, infer from GS
  if (playerType === PlayerType.PITCHER) {
    const gs = getNumber(row, 'GS');
    const g = getNumber(row, 'G');

    // If GS >= 50% of G, consider them a starter
    if (gs > 0 && gs >= g * 0.5) {
      return [PlayerPosition.SP];
    } else {
      return [PlayerPosition.RP];
    }
  }

  // For hitters without position data, default to OF
  // This will need to be manually corrected or imported from another source
  return [PlayerPosition.OF];
}

export interface CSVParseResult {
  players: Player[];
  errors: string[];
  skipped: number;
}

/**
 * Parse FanGraphs CSV file (hitters or pitchers)
 */
export async function parseFanGraphsCSV(
  file: File,
  scoringWeights: ScoringWeights,
  playerType?: PlayerType
): Promise<CSVParseResult> {
  return new Promise((resolve) => {
    const players: Player[] = [];
    const errors: string[] = [];
    let skipped = 0;
    let mlbamIdCount = 0; // Debug: count players with MLBAM IDs

    Papa.parse(file, {
      header: true,
      dynamicTyping: false, // Keep as strings to handle better
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        results.data.forEach((row: any, index: number) => {
          try {
            const name = row.Name?.trim();
            if (!name) {
              skipped++;
              return;
            }

            const team = row.Team?.trim() || 'FA';
            const ab = getNumber(row, 'AB');
            const ip = getNumber(row, 'IP');

            // Determine if hitter or pitcher
            let type: PlayerType;
            if (playerType) {
              type = playerType;
            } else {
              // Auto-detect: if AB > 0, it's a hitter, if IP > 0, it's a pitcher
              type = ab > 0 ? PlayerType.HITTER : PlayerType.PITCHER;
            }

            const hittingStats = type === PlayerType.HITTER ? extractHittingStats(row) : undefined;
            const pitchingStats = type === PlayerType.PITCHER ? extractPitchingStats(row) : undefined;

            const positions = inferPositions(row, type);

            if (positions.length === 0) {
              errors.push(`Row ${index + 2}: ${name} has no valid positions`);
              skipped++;
              return;
            }

            // Extract MLBAMID for position eligibility lookup
            const mlbamId = row.MLBAMID || row.MLB || row.mlbamid;
            const parsedMlbamId = mlbamId ? parseInt(mlbamId, 10) : undefined;

            // Debug: Log first few MLBAM IDs
            if (parsedMlbamId && !isNaN(parsedMlbamId)) {
              mlbamIdCount++;
              if (mlbamIdCount <= 3) {
                console.log(`Player ${name}: MLBAMID = ${parsedMlbamId} (raw: "${mlbamId}")`);
              }
            }

            const player: Player = {
              id: `${name}_${team}_${type}`.replace(/[^a-zA-Z0-9_]/g, '_'),
              name,
              team,
              positions,
              playerType: type,
              mlbamId: parsedMlbamId && !isNaN(parsedMlbamId) ? parsedMlbamId : undefined,
              hittingStats,
              pitchingStats,
              totalPoints: 0,
              pointsPerGame: 0,
              vor: 0,
              adp: row.ADP ? getNumber(row, 'ADP') : null,
              age: row.Age ? getNumber(row, 'Age') : undefined,
              isDrafted: false,
              draftedBy: null,
              draftRound: null,
              draftPick: null,
              isKeeper: false,
            };

            // Calculate fantasy points
            const scoring = calculatePlayerPoints(player, scoringWeights);
            player.totalPoints = scoring.totalPoints;
            player.pointsPerGame = scoring.pointsPerGame;

            players.push(player);
          } catch (error) {
            errors.push(`Row ${index + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`);
            skipped++;
          }
        });

        console.log(`CSV Parse complete: ${players.length} players, ${mlbamIdCount} with MLBAM IDs`);
        resolve({ players, errors, skipped });
      },
      error: (error) => {
        resolve({
          players: [],
          errors: [`CSV parse error: ${error.message}`],
          skipped: 0,
        });
      },
    });
  });
}

/**
 * Merge hitter and pitcher arrays
 */
export function mergePlayers(hitters: Player[], pitchers: Player[]): Player[] {
  return [...hitters, ...pitchers];
}

/**
 * Validate player data
 */
export function validatePlayers(players: Player[]): string[] {
  const errors: string[] = [];
  const names = new Map<string, number>();

  players.forEach((player, index) => {
    // Check for duplicates
    const key = `${player.name}_${player.team}`;
    if (names.has(key)) {
      errors.push(`Duplicate player: ${player.name} (${player.team}) at rows ${names.get(key)! + 1} and ${index + 1}`);
    } else {
      names.set(key, index);
    }

    // Check for missing required stats
    if (player.playerType === PlayerType.HITTER && !player.hittingStats) {
      errors.push(`${player.name}: Missing hitting stats`);
    }
    if (player.playerType === PlayerType.PITCHER && !player.pitchingStats) {
      errors.push(`${player.name}: Missing pitching stats`);
    }

    // Check for zero games
    const games = player.hittingStats?.G || player.pitchingStats?.G || 0;
    if (games === 0) {
      errors.push(`${player.name}: Zero games projected`);
    }
  });

  return errors;
}
