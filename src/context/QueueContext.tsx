import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Player } from '../types';
import { QueueItem } from '../types/queue';
import { saveToStorage, loadFromStorage } from '../utils/helpers/localStorage';
import { STORAGE_KEYS } from '../utils/helpers/constants';
import { fetchPlayerNews, clearPlayerNewsCache } from '../utils/api/playerNews';

interface QueueContextValue {
  queue: QueueItem[];
  addToQueue: (playerId: string, notes?: string) => void;
  removeFromQueue: (itemId: string) => void;
  updateNotes: (itemId: string, notes: string) => void;
  updatePriority: (itemId: string, newPriority: number) => void;
  reorderQueue: (startIndex: number, endIndex: number) => void;
  refreshNews: (itemId: string, players: Player[]) => Promise<void>;
  refreshAllNews: (players: Player[]) => Promise<void>;
  clearDrafted: (players: Player[]) => void;
  clearAll: () => void;
  getQueueItem: (itemId: string) => QueueItem | undefined;
}

const QueueContext = createContext<QueueContextValue | undefined>(undefined);

export function QueueProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<QueueItem[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = loadFromStorage<QueueItem[]>(STORAGE_KEYS.QUEUE);
    if (saved && Array.isArray(saved)) {
      setQueue(saved);
    }
  }, []);

  // Auto-save to localStorage when queue changes
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.QUEUE, queue);
  }, [queue]);

  const addToQueue = (playerId: string, notes: string = '') => {
    // Check if player is already in queue
    if (queue.some(item => item.playerId === playerId)) {
      return; // Don't add duplicates
    }

    const newItem: QueueItem = {
      id: `queue-${Date.now()}-${playerId}`,
      playerId,
      priority: queue.length, // Add to end by default
      notes,
      addedAt: new Date().toISOString(),
      news: [],
    };

    setQueue([...queue, newItem]);
  };

  const removeFromQueue = (itemId: string) => {
    const newQueue = queue.filter(item => item.id !== itemId);

    // Recalculate priorities to keep them sequential
    const reorderedQueue = newQueue.map((item, index) => ({
      ...item,
      priority: index,
    }));

    setQueue(reorderedQueue);
  };

  const updateNotes = (itemId: string, notes: string) => {
    setQueue(queue.map(item =>
      item.id === itemId ? { ...item, notes } : item
    ));
  };

  const updatePriority = (itemId: string, newPriority: number) => {
    const item = queue.find(i => i.id === itemId);
    if (!item) return;

    const oldPriority = item.priority;

    // Update priorities for affected items
    const updatedQueue = queue.map(i => {
      if (i.id === itemId) {
        return { ...i, priority: newPriority };
      }

      // Shift other items
      if (newPriority < oldPriority) {
        // Moving up - shift items down
        if (i.priority >= newPriority && i.priority < oldPriority) {
          return { ...i, priority: i.priority + 1 };
        }
      } else {
        // Moving down - shift items up
        if (i.priority <= newPriority && i.priority > oldPriority) {
          return { ...i, priority: i.priority - 1 };
        }
      }

      return i;
    });

    // Sort by priority
    setQueue(updatedQueue.sort((a, b) => a.priority - b.priority));
  };

  const reorderQueue = (startIndex: number, endIndex: number) => {
    const result = Array.from(queue);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);

    // Update priorities to match new order
    const reorderedQueue = result.map((item, index) => ({
      ...item,
      priority: index,
    }));

    setQueue(reorderedQueue);
  };

  const refreshNews = async (itemId: string, players: Player[]) => {
    const item = queue.find(i => i.id === itemId);
    if (!item) return;

    const player = players.find(p => p.id === item.playerId);
    if (!player) return;

    try {
      // Clear cache to force refresh
      clearPlayerNewsCache(player.name, player.team);

      // Fetch fresh news
      const news = await fetchPlayerNews(player.name, player.team);

      setQueue(queue.map(i =>
        i.id === itemId ? { ...i, news } : i
      ));
    } catch (error) {
      console.error(`Failed to refresh news for ${player.name}:`, error);
    }
  };

  const refreshAllNews = async (players: Player[]) => {
    // Refresh news for all items in queue
    const updatedQueue = await Promise.all(
      queue.map(async (item) => {
        const player = players.find(p => p.id === item.playerId);
        if (!player) return item;

        try {
          clearPlayerNewsCache(player.name, player.team);
          const news = await fetchPlayerNews(player.name, player.team);
          return { ...item, news };
        } catch (error) {
          console.error(`Failed to refresh news for ${player.name}:`, error);
          return item;
        }
      })
    );

    setQueue(updatedQueue);
  };

  const clearDrafted = (players: Player[]) => {
    const newQueue = queue.filter(item => {
      const player = players.find(p => p.id === item.playerId);
      return player && !player.isDrafted && !player.isKeeper;
    });

    // Recalculate priorities
    const reorderedQueue = newQueue.map((item, index) => ({
      ...item,
      priority: index,
    }));

    setQueue(reorderedQueue);
  };

  const clearAll = () => {
    setQueue([]);
    saveToStorage(STORAGE_KEYS.QUEUE, null);
  };

  const getQueueItem = (itemId: string): QueueItem | undefined => {
    return queue.find(item => item.id === itemId);
  };

  return (
    <QueueContext.Provider
      value={{
        queue,
        addToQueue,
        removeFromQueue,
        updateNotes,
        updatePriority,
        reorderQueue,
        refreshNews,
        refreshAllNews,
        clearDrafted,
        clearAll,
        getQueueItem,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
}

export function useQueue() {
  const context = useContext(QueueContext);
  if (!context) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
}
