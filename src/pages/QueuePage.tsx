import { useState, useMemo } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { useQueue } from '../context/QueueContext';
import { useLeague } from '../context/LeagueContext';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { QueueItem } from '../components/queue/QueueItem';
import { AddPlayerModal } from '../components/queue/AddPlayerModal';

type SortBy = 'priority' | 'vor' | 'adp' | 'points';

export function QueuePage() {
  const { players } = usePlayer();
  const { config } = useLeague();
  const {
    queue,
    addToQueue,
    removeFromQueue,
    updateNotes,
    reorderQueue,
    refreshNews,
    refreshAllNews,
    clearDrafted,
  } = useQueue();

  const [showAddModal, setShowAddModal] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('priority');
  const [hideDrafted, setHideDrafted] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);

  // Setup drag sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Enrich queue with player data
  const enrichedQueue = useMemo(() => {
    return queue
      .map(item => {
        const player = players.find(p => p.id === item.playerId);
        return { ...item, player };
      })
      .filter(item => {
        if (hideDrafted && item.player?.isDrafted) {
          return false;
        }
        return true;
      });
  }, [queue, players, hideDrafted]);

  // Sort queue
  const sortedQueue = useMemo(() => {
    const sorted = [...enrichedQueue];

    switch (sortBy) {
      case 'priority':
        sorted.sort((a, b) => a.priority - b.priority);
        break;
      case 'vor':
        sorted.sort((a, b) => (b.player?.vor || 0) - (a.player?.vor || 0));
        break;
      case 'adp':
        sorted.sort((a, b) => (a.player?.adp || 999) - (b.player?.adp || 999));
        break;
      case 'points':
        sorted.sort((a, b) => (b.player?.totalPoints || 0) - (a.player?.totalPoints || 0));
        break;
    }

    return sorted;
  }, [enrichedQueue, sortBy]);

  // Get available players (not in queue, not drafted if filter enabled)
  const availablePlayers = useMemo(() => {
    const queuedPlayerIds = new Set(queue.map(q => q.playerId));
    return players.filter(p =>
      !queuedPlayerIds.has(p.id) && !p.isDrafted
    );
  }, [players, queue]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedQueue.findIndex(item => item.id === active.id);
      const newIndex = sortedQueue.findIndex(item => item.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        reorderQueue(oldIndex, newIndex);
      }
    }
  };

  const handleRefreshAll = async () => {
    setRefreshingAll(true);
    await refreshAllNews(players);
    setRefreshingAll(false);
  };

  if (!config) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card">
          <p className="text-gray-600">Please complete league setup first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Player Queue</h1>
        <p className="text-gray-600">
          Track players of interest and prioritize your draft targets
        </p>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-4 items-center">
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
            >
              + Add Player
            </button>

            <button
              onClick={() => clearDrafted(players)}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              disabled={!queue.some(q => players.find(p => p.id === q.playerId)?.isDrafted)}
            >
              Clear Drafted
            </button>

            <button
              onClick={handleRefreshAll}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              disabled={refreshingAll || queue.length === 0}
            >
              {refreshingAll ? 'Refreshing...' : '🔄 Refresh News'}
            </button>
          </div>

          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={hideDrafted}
                onChange={(e) => setHideDrafted(e.target.checked)}
                className="rounded"
              />
              Hide Drafted
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            >
              <option value="priority">Sort: Priority</option>
              <option value="vor">Sort: VOR</option>
              <option value="adp">Sort: ADP</option>
              <option value="points">Sort: Points</option>
            </select>
          </div>
        </div>
      </div>

      {/* Queue List */}
      {sortedQueue.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 text-lg mb-4">Your queue is empty</p>
          <p className="text-gray-400 mb-6">
            Add players to track them and prioritize your draft picks
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
          >
            Add Your First Player
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sortedQueue.map(item => item.id)}
              strategy={verticalListSortingStrategy}
              disabled={sortBy !== 'priority'}
            >
              {sortedQueue.map((item, index) => (
                <QueueItem
                  key={item.id}
                  item={item}
                  index={index}
                  isDraggable={sortBy === 'priority'}
                  onUpdateNotes={(notes) => updateNotes(item.id, notes)}
                  onRefreshNews={() => refreshNews(item.id, players)}
                  onRemove={() => removeFromQueue(item.id)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Info Card */}
      <div className="card bg-blue-50 border-2 border-blue-200">
        <h3 className="font-semibold mb-2 text-blue-900">How the Queue Works</h3>
        <div className="text-sm text-blue-800 space-y-2">
          <p>
            <strong>Priority Order:</strong> Drag and drop players to reorder your queue (only works when sorting by Priority)
          </p>
          <p>
            <strong>Notes:</strong> Click on a player's notes section to add personal reminders or draft strategy notes
          </p>
          <p>
            <strong>Player News:</strong> Click "Refresh News" to fetch the latest updates (currently a placeholder feature)
          </p>
          <p>
            <strong>Drafted Players:</strong> Use "Hide Drafted" to filter out players who have already been picked, or "Clear Drafted" to remove them permanently
          </p>
        </div>
      </div>

      {/* Add Player Modal */}
      {showAddModal && (
        <AddPlayerModal
          availablePlayers={availablePlayers}
          onAdd={(playerId, notes) => {
            addToQueue(playerId, notes);
            setShowAddModal(false);
          }}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </div>
  );
}
