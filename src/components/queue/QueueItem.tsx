import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { QueueItem as QueueItemType } from '../../types/queue';
import { Player } from '../../types';
import { PlayerNewsSection } from './PlayerNewsSection';

interface QueueItemProps {
  item: QueueItemType & { player?: Player };
  index: number;
  isDraggable: boolean;
  onUpdateNotes: (notes: string) => void;
  onRefreshNews: () => void;
  onRemove: () => void;
}

export function QueueItem({
  item,
  index,
  isDraggable,
  onUpdateNotes,
  onRefreshNews,
  onRemove,
}: QueueItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !isDraggable });

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState(item.notes);
  const [showNews, setShowNews] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const player = item.player;

  if (!player) {
    return (
      <div ref={setNodeRef} style={style} className="card bg-red-50 border-red-200">
        <p className="text-red-600">Player not found</p>
      </div>
    );
  }

  const isDrafted = player.isDrafted;

  const handleSaveNotes = () => {
    onUpdateNotes(notesValue);
    setIsEditingNotes(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card ${isDrafted ? 'bg-gray-100 opacity-75' : ''} ${
        isDragging ? 'shadow-lg' : ''
      }`}
    >
      <div className="flex gap-4">
        {/* Drag Handle */}
        {isDraggable && (
          <div
            {...attributes}
            {...listeners}
            className="flex items-start cursor-grab active:cursor-grabbing pt-2"
          >
            <div className="text-gray-400 hover:text-gray-600 text-xl">
              ⋮⋮
            </div>
          </div>
        )}

        {/* Priority Number */}
        <div className="flex items-start pt-2">
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
            #{index + 1}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {/* Player Info Header */}
          <div className="flex justify-between items-start mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`text-lg font-bold ${isDrafted ? 'line-through text-gray-500' : ''}`}>
                  {player.name}
                </h3>
                {isDrafted && (
                  <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded">
                    DRAFTED
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-600">
                {player.team} • {player.positions.join('/')}
              </div>
            </div>

            <button
              onClick={onRemove}
              className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
            >
              Remove
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-4 mb-3">
            <div>
              <div className="text-xs text-gray-600">VOR</div>
              <div className="font-bold text-sm">
                {player.vor !== undefined ? player.vor.toFixed(1) : 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-600">Total Points</div>
              <div className="font-bold text-sm">{player.totalPoints.toFixed(0)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-600">ADP</div>
              <div className="font-bold text-sm">
                {player.adp !== undefined ? player.adp.toFixed(0) : 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-600">PPG</div>
              <div className="font-bold text-sm">{player.pointsPerGame.toFixed(2)}</div>
            </div>
          </div>

          {/* Notes Section */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-700">Notes</label>
              {!isEditingNotes && (
                <button
                  onClick={() => setIsEditingNotes(true)}
                  className="text-xs text-blue-600 hover:text-blue-700"
                >
                  {item.notes ? 'Edit' : 'Add Notes'}
                </button>
              )}
            </div>

            {isEditingNotes ? (
              <div className="space-y-2">
                <textarea
                  value={notesValue}
                  onChange={(e) => setNotesValue(e.target.value)}
                  placeholder="Add your notes about this player..."
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  rows={3}
                  autoFocus
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveNotes}
                    className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setNotesValue(item.notes);
                      setIsEditingNotes(false);
                    }}
                    className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : item.notes ? (
              <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">{item.notes}</p>
            ) : (
              <p className="text-sm text-gray-400 italic">No notes yet</p>
            )}
          </div>

          {/* News Section */}
          <PlayerNewsSection
            news={item.news || []}
            playerName={player.name}
            isExpanded={showNews}
            onToggle={() => setShowNews(!showNews)}
            onRefresh={onRefreshNews}
          />
        </div>
      </div>
    </div>
  );
}
