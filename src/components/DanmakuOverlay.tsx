import React, { useEffect, useState } from 'react';
import { DanmakuComment } from '../types/drama';

interface DanmakuOverlayProps {
  comments: DanmakuComment[];
  currentTime: number;
  isEnabled: boolean;
}

interface ActiveDanmakuItem {
  id: string;
  text: string;
  color: string;
  topPercent: number;
  durationSec: number;
  senderName?: string;
}

export const DanmakuOverlay: React.FC<DanmakuOverlayProps> = ({
  comments,
  currentTime,
  isEnabled
}) => {
  const [activeItems, setActiveItems] = useState<ActiveDanmakuItem[]>([]);
  const [shownIds, setShownIds] = useState<Set<string>>(new Set());

  // Reset shown ids if time goes back significantly
  useEffect(() => {
    setShownIds(prev => {
      if (currentTime < 2) return new Set();
      return prev;
    });
  }, [currentTime]);

  useEffect(() => {
    if (!isEnabled) {
      setActiveItems([]);
      return;
    }

    const newCommentsToTrigger = comments.filter(c => {
      // Trigger if within 1.5s window and not already shown
      const diff = Math.abs(currentTime - c.timeSec);
      return diff <= 1.2 && !shownIds.has(c.id);
    });

    if (newCommentsToTrigger.length > 0) {
      const addedItems: ActiveDanmakuItem[] = newCommentsToTrigger.map(c => {
        // Randomize row lane between 10% and 75% height
        const lane = Math.floor(Math.random() * 5);
        const topPercent = 12 + lane * 14;
        const durationSec = 7 + Math.random() * 3;
        return {
          id: `${c.id}-${Date.now()}`,
          text: c.text,
          color: c.color || '#ffffff',
          topPercent,
          durationSec,
          senderName: c.senderName
        };
      });

      setActiveItems(prev => [...prev, ...addedItems]);
      setShownIds(prev => {
        const next = new Set(prev);
        newCommentsToTrigger.forEach(c => next.add(c.id));
        return next;
      });
    }
  }, [currentTime, comments, isEnabled, shownIds]);

  // Clean up completed animations
  const handleAnimationEnd = (id: string) => {
    setActiveItems(prev => prev.filter(item => item.id !== id));
  };

  if (!isEnabled) return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      <style>{`
        @keyframes danmakuFly {
          0% {
            transform: translateX(100vw);
          }
          100% {
            transform: translateX(-100%);
          }
        }
      `}</style>
      {activeItems.map(item => (
        <div
          key={item.id}
          onAnimationEnd={() => handleAnimationEnd(item.id)}
          style={{
            position: 'absolute',
            top: `${item.topPercent}%`,
            right: 0,
            whiteSpace: 'nowrap',
            animation: `danmakuFly ${item.durationSec}s linear forwards`,
            color: item.color,
            textShadow: '0 2px 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7)',
            fontSize: '1.05rem',
            fontWeight: 600,
            letterSpacing: '0.02em',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            padding: '4px 12px',
            borderRadius: '9999px',
            border: `1px solid ${item.color}40`,
            backdropFilter: 'blur(2px)'
          }}
        >
          {item.senderName && (
            <span className="text-xs opacity-75 font-normal text-rose-300">
              [{item.senderName}]
            </span>
          )}
          <span>{item.text}</span>
        </div>
      ))}
    </div>
  );
};
