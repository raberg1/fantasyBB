export interface QueueItem {
  id: string;
  playerId: string;
  priority: number; // Lower = higher priority (0 is highest)
  notes: string;
  addedAt: string; // ISO timestamp
  news?: PlayerNews[];
}

export interface PlayerNews {
  headline: string;
  snippet: string;
  source: string;
  publishedAt: string; // ISO timestamp
  url?: string;
}

export interface QueueFilters {
  showDrafted: boolean; // Whether to show drafted players
  sortBy: 'priority' | 'vor' | 'adp' | 'addedAt';
}
