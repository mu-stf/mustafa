'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, AlertCircle, Upload } from 'lucide-react';

interface Day {
  id: string;
  day_number: number;
  status: 'pending' | 'completed' | 'missed' | 'compensated';
  date: string;
  note?: string;
  proof_url?: string;
}

interface DayModalProps {
  day: Day | null;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (dayId: string, note: string, proofUrl: string) => Promise<void>;
}

export default function DayModal({ day, isOpen, onClose, onComplete }: DayModalProps) {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [proofFile, setProofFile] = useState<string | null>(null);

  if (!isOpen || !day) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await onComplete(day.id, note, proofFile || '');
    setLoading(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className={`p-6 ${
                day.status === 'completed' || day.status === 'compensated' ? 'bg-emerald-50' :
                day.status === 'missed' ? 'bg-red-50' : 'bg-stone-50'
              }`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-bold font-display text-stone-900">
                      Day {day.day_number}
                    </h3>
                    <p className="text-sm text-stone-500 font-medium mt-1">
                      {new Date(day.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                  <button onClick={onClose} className="text-stone-400 hover:text-stone-600">
                    <X className="h-6 w-6" />
                  </button>
                </div>
                
                <div className="mt-4 flex items-center gap-2">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                    ${day.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                      day.status === 'compensated' ? 'bg-yellow-100 text-yellow-800' :
                      day.status === 'missed' ? 'bg-red-100 text-red-800' :
                      'bg-stone-200 text-stone-800'}`}>
                    {day.status}
                  </span>
                </div>
              </div>

              <div className="p-6">
                {day.status === 'pending' ? (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1">
                        Daily Note
                      </label>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500 min-h-[100px]"
                        placeholder="How did it go today?"
                        required
                      />
                    </div>

                    <div className="border-2 border-dashed border-stone-300 rounded-lg p-6 text-center hover:border-emerald-500 transition-colors cursor-pointer relative">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      {proofFile ? (
                        <div className="relative h-32 w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={proofFile} alt="Proof" className="h-full w-full object-contain mx-auto" />
                          <p className="text-xs text-emerald-600 mt-2">File selected</p>
                        </div>
                      ) : (
                        <>
                          <Upload className="h-8 w-8 mx-auto text-stone-400 mb-2" />
                          <p className="text-sm text-stone-500">Upload Proof (Optional)</p>
                          <p className="text-xs text-stone-400 mt-1">Click to select image</p>
                        </>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-lg shadow-emerald-600/20 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {loading ? 'Completing...' : (
                        <>
                          <Check className="h-5 w-5" />
                          Mark as Completed
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    {day.note && (
                      <div className="bg-stone-50 p-4 rounded-lg border border-stone-100">
                        <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">Note</h4>
                        <p className="text-stone-700">{day.note}</p>
                      </div>
                    )}
                    
                    {day.status === 'missed' && (
                      <div className="flex items-start gap-3 p-4 bg-red-50 text-red-800 rounded-lg">
                        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                        <p className="text-sm">
                          You missed this day. A make-up day has been added to the end of your challenge.
                        </p>
                      </div>
                    )}

                    {day.status === 'compensated' && (
                      <div className="flex items-start gap-3 p-4 bg-yellow-50 text-yellow-800 rounded-lg">
                        <Check className="h-5 w-5 shrink-0 mt-0.5" />
                        <p className="text-sm">
                          This missed day was compensated by completing a make-up day!
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
