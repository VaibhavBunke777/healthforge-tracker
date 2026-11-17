import React, { useState, useEffect } from 'react';
import { Modal } from '../layout/Modal';
import { useApp } from '../../context/AppContext';
import { ActiveUserId, USERS } from '../../types/goals';
import { getTodayDateString, getAdjacentDate, formatDisplayDate } from '../../utils/dateUtils';
import { Scale, Calendar, User, Users, Check, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface LogWeightModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
  initialUserId?: ActiveUserId;
}

export const LogWeightModal: React.FC<LogWeightModalProps> = ({
  isOpen,
  onClose,
  initialDate,
  initialUserId,
}) => {
  const {
    activeDate,
    activeUser,
    userProfile,
    currentDayMetrics,
    updateDailyWeight,
    updateProfile,
  } = useApp();

  const [selectedUser, setSelectedUser] = useState<ActiveUserId>(
    initialUserId || activeUser
  );
  const [applyToBothUsers, setApplyToBothUsers] = useState<boolean>(false);
  const [weighDate, setWeighDate] = useState<string>(
    initialDate || activeDate || getTodayDateString()
  );
  const [weightKg, setWeightKg] = useState<string>(
    currentDayMetrics?.weightKg ? String(currentDayMetrics.weightKg) : String(userProfile.weightKg || 78.5)
  );
  const [waistInches, setWaistInches] = useState<string>(
    currentDayMetrics?.waistInches ? String(currentDayMetrics.waistInches) : (userProfile.waistInches ? String(userProfile.waistInches) : '')
  );
  const [steps, setSteps] = useState<string>(
    currentDayMetrics?.steps ? String(currentDayMetrics.steps) : ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Sync state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedUser(initialUserId || activeUser);
      setWeighDate(initialDate || activeDate || getTodayDateString());
      setWeightKg(
        currentDayMetrics?.weightKg ? String(currentDayMetrics.weightKg) : String(userProfile.weightKg || 78.5)
      );
      setWaistInches(
        currentDayMetrics?.waistInches
          ? String(currentDayMetrics.waistInches)
          : userProfile.waistInches
          ? String(userProfile.waistInches)
          : ''
      );
      setSteps(currentDayMetrics?.steps ? String(currentDayMetrics.steps) : '');
      setSuccessMessage('');
      setApplyToBothUsers(false);
    }
  }, [isOpen, initialDate, initialUserId, activeDate, activeUser, currentDayMetrics, userProfile]);

  const parsedWeight = parseFloat(weightKg);
  const parsedWaist = parseFloat(waistInches) || undefined;
  const parsedSteps = parseInt(steps, 10) || undefined;

  const weightLbs = parsedWeight && !isNaN(parsedWeight)
    ? (parsedWeight * 2.20462).toFixed(1)
    : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(parsedWeight) || parsedWeight <= 0 || isSaving) return;

    setIsSaving(true);
    try {
      if (applyToBothUsers) {
        // Apply to both Vaibhav and Manav
        await Promise.all([
          updateDailyWeight(parsedWeight, parsedWaist, parsedSteps, weighDate, 'vaibhav'),
          updateDailyWeight(parsedWeight, parsedWaist, parsedSteps, weighDate, 'manav'),
        ]);

        await updateProfile({
          ...userProfile,
          weightKg: parsedWeight,
          waistInches: parsedWaist !== undefined ? parsedWaist : userProfile.waistInches,
        });

        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        setSuccessMessage(`Weight ${parsedWeight} kg recorded for both Vaibhav & Manav!`);
      } else {
        // Apply to selected user
        await updateDailyWeight(parsedWeight, parsedWaist, parsedSteps, weighDate, selectedUser);

        if (selectedUser === activeUser) {
          await updateProfile({
            ...userProfile,
            weightKg: parsedWeight,
            waistInches: parsedWaist !== undefined ? parsedWaist : userProfile.waistInches,
          });
        }

        const userName = USERS.find((u) => u.id === selectedUser)?.name || 'User';
        confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
        setSuccessMessage(`Weight ${parsedWeight} kg recorded for ${userName}!`);
      }

      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Failed to log weight:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Log Body Weight"
      subtitle="Track morning scale weight and measurements over time"
      maxWidth="md"
    >
      <form onSubmit={handleSave} className="space-y-4 pt-1">
        {/* User Space Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-500" />
              Target User
            </span>
            {applyToBothUsers && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Syncing Both Users
              </span>
            )}
          </label>

          <div className="grid grid-cols-2 gap-2">
            {USERS.map((user) => {
              const isSelected = selectedUser === user.id && !applyToBothUsers;
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => {
                    setSelectedUser(user.id);
                    setApplyToBothUsers(false);
                  }}
                  className={`p-2.5 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? user.id === 'vaibhav'
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/50 shadow-sm ring-2 ring-blue-500/20'
                        : 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 shadow-sm ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black text-white ${
                        user.id === 'vaibhav' ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      {user.name.charAt(0)}
                    </div>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {user.name}
                    </span>
                  </div>
                  {isSelected && (
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-[10px] ${
                        user.id === 'vaibhav' ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Option to apply changes to both users */}
          <div className="mt-2 flex items-center justify-between px-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={applyToBothUsers}
                onChange={(e) => setApplyToBothUsers(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                Apply this weight measurement to both Vaibhav & Manav
              </span>
            </label>
          </div>
        </div>

        {/* Date Selection */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              Weigh-in Date
            </label>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setWeighDate(getTodayDateString())}
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setWeighDate(getAdjacentDate(getTodayDateString(), -1))}
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              >
                Yesterday
              </button>
            </div>
          </div>
          <input
            type="date"
            value={weighDate}
            onChange={(e) => setWeighDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Logging for: <span className="font-semibold text-slate-600 dark:text-slate-300">{formatDisplayDate(weighDate)}</span>
          </p>
        </div>

        {/* Weight Input */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Morning Scale Weight (kg) *
            </label>
            {weightLbs && (
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                ≈ {weightLbs} lbs
              </span>
            )}
          </div>
          <div className="relative">
            <input
              type="number"
              step="0.1"
              min="30"
              max="250"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="e.g. 78.4"
              className="w-full px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xl font-black text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              kg
            </span>
          </div>
        </div>

        {/* Optional Waist & Steps */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Waist (inches) <span className="text-[10px] text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="number"
              step="0.1"
              value={waistInches}
              onChange={(e) => setWaistInches(e.target.value)}
              placeholder="e.g. 32.5"
              className="w-full px-3 py-2 text-sm font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Daily Steps <span className="text-[10px] text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="number"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="e.g. 10000"
              className="w-full px-3 py-2 text-sm font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-fadeIn">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isNaN(parsedWeight) || parsedWeight <= 0 || isSaving}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-black text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Scale className="w-4 h-4" />
            <span>{isSaving ? 'Recording Weight...' : 'Save Weight Entry'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
