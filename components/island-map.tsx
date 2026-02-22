'use client';

import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import DayModal from './day-modal';
import confetti from 'canvas-confetti';

interface Day {
  id: string;
  day_number: number;
  status: 'pending' | 'completed' | 'missed' | 'compensated';
  date: string;
  note?: string;
  proof_url?: string;
}

interface IslandMapProps {
  challengeId: string;
  days: Day[];
}

export default function IslandMap({ challengeId, days }: IslandMapProps) {
  const [selectedDay, setSelectedDay] = useState<Day | null>(null);
  const [localDays, setLocalDays] = useState(days);

  // Generate positions for the path (S-curve)
  const positions = useMemo(() => {
    return localDays.map((_, i) => {
      const progress = i / (localDays.length - 1 || 1);
      // S-curve logic
      const x = 50 + 35 * Math.sin(progress * Math.PI * 4); // Wiggle left/right
      const y = 90 - (progress * 80); // Bottom to top
      return { x, y };
    });
  }, [localDays.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleComplete = async (dayId: string, note: string, proofUrl: string) => {
    try {
      const res = await fetch(`/api/challenges/${challengeId}/days/${dayId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ note, proofUrl }),
      });
      
      if (!res.ok) throw new Error('Failed');

      // Optimistic update
      setLocalDays((prev) =>
        prev.map((d) =>
          d.id === dayId ? { ...d, status: 'completed', note, proof_url: proofUrl } : d
        )
      );

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10B981', '#34D399', '#059669']
      });

      // Refresh data in background
      // router.refresh() is better but for now this is fine
    } catch (error) {
      console.error(error);
      alert('Failed to complete day');
    }
  };

  // Calculate island growth based on completed days
  const completedCount = localDays.filter(d => d.status === 'completed' || d.status === 'compensated').length;
  const progressPercent = (completedCount / 30) * 100; // Base on 30 days for visual growth

  return (
    <div className="relative w-full h-[800px] bg-[#4ECDC4] overflow-hidden rounded-3xl shadow-2xl border-4 border-[#29A099]">
      {/* Water Background / Texture */}
      <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
      
      {/* The Island Base - Grows with progress */}
      <motion.div 
        className="absolute left-1/2 bottom-0 -translate-x-1/2 bg-[#FFE66D] rounded-t-full shadow-xl"
        style={{ 
          width: `${Math.min(100, 40 + progressPercent * 0.6)}%`, 
          height: `${Math.min(100, 30 + progressPercent * 0.7)}%`,
          backgroundColor: '#e6d5a7' 
        }}
        layout
      >
        {/* Island Texture */}
        <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] rounded-t-full"></div>
      </motion.div>

      {/* Path SVG */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path
          d={`M ${positions.map(p => `${p.x} ${p.y}`).join(' L ')}`}
          fill="none"
          stroke="#D4C596"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="4 4" 
          className="opacity-80"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={`M ${positions.map(p => `${p.x} ${p.y}`).join(' L ')}`}
          fill="none"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="0.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Nodes */}
      {localDays.map((day, i) => {
        const pos = positions[i];
        const isClickable = day.status === 'pending' || day.status === 'completed' || day.status === 'missed' || day.status === 'compensated';
        
        return (
          <motion.button
            key={day.id}
            className={`absolute w-10 h-10 -ml-5 -mt-5 rounded-full flex items-center justify-center text-xs font-bold shadow-lg z-20 transition-transform hover:scale-110
              ${day.status === 'completed' ? 'bg-emerald-500 text-white ring-4 ring-emerald-200' :
                day.status === 'compensated' ? 'bg-yellow-500 text-white ring-4 ring-yellow-200' :
                day.status === 'missed' ? 'bg-red-500 text-white ring-4 ring-red-200' :
                'bg-white text-stone-600 ring-4 ring-stone-200'}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onClick={() => setSelectedDay(day)}
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.9 }}
          >
            {day.status === 'completed' || day.status === 'compensated' ? '✓' : day.day_number}
          </motion.button>
        );
      })}

      {/* Decorative Assets (Trees, etc.) - Unlocked by progress */}
      {completedCount > 2 && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute bottom-[20%] left-[20%] text-4xl z-10">🌴</motion.div>
      )}
      {completedCount > 5 && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute bottom-[30%] right-[20%] text-4xl z-10">🌲</motion.div>
      )}
      {completedCount > 10 && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute bottom-[50%] left-[30%] text-5xl z-10">🏠</motion.div>
      )}
      {completedCount > 20 && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-[30%] right-[30%] text-6xl z-10">🏰</motion.div>
      )}

      <DayModal
        day={selectedDay}
        isOpen={!!selectedDay}
        onClose={() => setSelectedDay(null)}
        onComplete={handleComplete}
      />
    </div>
  );
}
