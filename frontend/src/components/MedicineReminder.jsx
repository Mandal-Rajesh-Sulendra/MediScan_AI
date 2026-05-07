/**
 * MedicineReminder.jsx
 * Standalone reminder feature — does NOT touch any existing OCR/Gemini/upload logic.
 * Uses Notification API + localStorage only. No database required.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Bell, X, Clock, Check, AlarmClock, BellRing, RefreshCw, Trash2 } from 'lucide-react';

// ── localStorage helpers ───────────────────────────────────────────────────────
const LS_KEY = 'mediscan_reminders_v2';

function loadReminders() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveReminders(list) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
  } catch {
    // Ignore storage errors silently
  }
}

// ── Time helpers ───────────────────────────────────────────────────────────────
function suggestTime(timingText) {
  if (!timingText || typeof timingText !== 'string') return '08:00';
  const t = timingText.toLowerCase();
  if (t.includes('morning') || t.includes('breakfast')) return '08:00';
  if (t.includes('afternoon') || t.includes('lunch') || t.includes('noon')) return '13:00';
  if (t.includes('evening')) return '18:00';
  if (t.includes('night') || t.includes('bedtime') || t.includes('dinner')) return '21:00';
  return '08:00';
}

function formatCountdown(targetTime) {
  try {
    const now = new Date();
    const [h, m] = (targetTime || '08:00').split(':').map(Number);
    const target = new Date(now);
    target.setHours(h, m, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const diff = Math.max(0, target - now);
    const hh = Math.floor(diff / 3600000);
    const mm = Math.floor((diff % 3600000) / 60000);
    const ss = Math.floor((diff % 60000) / 1000);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  } catch {
    return '00:00:00';
  }
}

function requestNotificationPermission() {
  try {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  } catch {
    // Notification API not supported
  }
}

function sendNotification(medicineName, dosage, time) {
  try {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('⏰ MediScan AI Reminder', {
        body: `Time to take ${medicineName || 'your medicine'}${dosage ? ` — ${dosage}` : ''} (${time || ''})`,
        icon: '/favicon.ico',
        tag: `mediscan-${medicineName}-${time}`,
      });
    }
  } catch {
    // Ignore notification errors
  }
}

// ── Countdown ticker ───────────────────────────────────────────────────────────
function Countdown({ time, taken }) {
  const [display, setDisplay] = useState('--:--:--');

  useEffect(() => {
    if (taken) return;
    const tick = () => setDisplay(formatCountdown(time));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [time, taken]);

  if (taken) {
    return <span className="text-xs font-semibold text-green-500">✓ Taken today</span>;
  }
  return <span className="text-xs font-mono font-semibold text-teal-600">Next in {display}</span>;
}

// ── Reminder Modal ─────────────────────────────────────────────────────────────
function ReminderModal({ med, onClose, onSave }) {
  if (!med) return null;

  const suggested = suggestTime(med.timing);
  const [time, setTime] = useState(suggested);
  const [frequency, setFrequency] = useState('daily');
  const [notifyEnabled, setNotifyEnabled] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (notifyEnabled) requestNotificationPermission();
    const reminder = {
      id: `${med.name || 'med'}-${Date.now()}`,
      medicineName: med.name || 'Unknown Medicine',
      dosage: med.dosage || '',
      time,
      frequency,
      notifyEnabled,
      taken: false,
      snoozedUntil: null,
      createdAt: Date.now(),
    };
    onSave(reminder);
    setSaved(true);
    setTimeout(onClose, 800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-teal-500 to-blue-500 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-xl">
              <AlarmClock size={20} className="text-white" />
            </div>
            <div>
              <h3 className="text-white font-bold text-base">Set Reminder</h3>
              <p className="text-white/75 text-xs">{med.name || 'Medicine'}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors p-1">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Time picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Reminder Time
            </label>
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 font-semibold text-lg focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
            {med.timing && (
              <p className="text-xs text-slate-400 mt-1.5">
                💡 Suggested from: <span className="font-medium text-slate-600">"{med.timing}"</span>
              </p>
            )}
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Frequency
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 'daily', label: 'Daily' },
                { val: 'twice', label: 'Twice/day' },
                { val: 'weekly', label: 'Weekly' },
              ].map(({ val, label }) => (
                <button
                  key={val}
                  onClick={() => setFrequency(val)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                    frequency === val
                      ? 'bg-teal-500 text-white border-teal-500'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Notification toggle */}
          <div className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
            <div className="flex items-center gap-2.5">
              <BellRing size={16} className="text-teal-500" />
              <div>
                <p className="text-sm font-semibold text-slate-700">Browser Notifications</p>
                <p className="text-xs text-slate-400">Alert at reminder time</p>
              </div>
            </div>
            <button
              onClick={() => setNotifyEnabled(v => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${notifyEnabled ? 'bg-teal-500' : 'bg-slate-300'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifyEnabled ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>

          {/* Dosage info */}
          {med.dosage && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-sm text-blue-800">
              <span className="font-semibold">Dosage:</span> {med.dosage}
            </div>
          )}

          {/* Save button */}
          <button
            onClick={handleSave}
            className={`w-full py-3.5 rounded-xl font-semibold text-white transition-all ${
              saved
                ? 'bg-green-500'
                : 'bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600 shadow'
            }`}
          >
            {saved ? '✓ Reminder Saved!' : 'Save Reminder'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── ReminderButton — exported, used inside MedicineCard ───────────────────────
export function ReminderButton({ med }) {
  const [showModal, setShowModal] = useState(false);
  const [activeReminder, setActiveReminder] = useState(null);

  // Load persisted reminder for this medicine
  useEffect(() => {
    if (!med || !med.name) return;
    const all = loadReminders();
    const found = all.find(r => r && r.medicineName === med.name);
    setActiveReminder(found || null);
  }, [med && med.name]);

  // Notification alarm checker
  useEffect(() => {
    if (!activeReminder || !activeReminder.notifyEnabled || !activeReminder.time) return;

    const check = () => {
      try {
        const now = new Date();
        const [h, m] = activeReminder.time.split(':').map(Number);
        const isTime = now.getHours() === h && now.getMinutes() === m;
        const isSnoozed = activeReminder.snoozedUntil && now < new Date(activeReminder.snoozedUntil);
        if (isTime && !activeReminder.taken && !isSnoozed) {
          sendNotification(activeReminder.medicineName, activeReminder.dosage, activeReminder.time);
        }
      } catch {
        // Ignore alarm errors
      }
    };

    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [activeReminder]);

  const handleSave = useCallback((reminder) => {
    if (!med || !med.name) return;
    const all = loadReminders().filter(r => r && r.medicineName !== med.name);
    const updated = [...all, reminder];
    saveReminders(updated);
    setActiveReminder(reminder);
  }, [med && med.name]);

  const markTaken = useCallback(() => {
    if (!activeReminder || !med || !med.name) return;
    const updated = { ...activeReminder, taken: true };
    const all = loadReminders().map(r => r && r.medicineName === med.name ? updated : r);
    saveReminders(all);
    setActiveReminder(updated);
    // Auto-reset at midnight
    try {
      const now = new Date();
      const msToMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
      setTimeout(() => {
        const reset = { ...updated, taken: false, snoozedUntil: null };
        const fresh = loadReminders().map(r => r && r.medicineName === med.name ? reset : r);
        saveReminders(fresh);
        setActiveReminder(reset);
      }, msToMidnight);
    } catch { /* ignore */ }
  }, [activeReminder, med && med.name]);

  const snooze5min = useCallback(() => {
    if (!activeReminder || !med || !med.name) return;
    const snoozedUntil = Date.now() + 5 * 60 * 1000;
    const updated = { ...activeReminder, snoozedUntil };
    const all = loadReminders().map(r => r && r.medicineName === med.name ? updated : r);
    saveReminders(all);
    setActiveReminder(updated);
  }, [activeReminder, med && med.name]);

  const deleteReminder = useCallback(() => {
    if (!med || !med.name) return;
    const all = loadReminders().filter(r => r && r.medicineName !== med.name);
    saveReminders(all);
    setActiveReminder(null);
  }, [med && med.name]);

  // Guard: don't render if medicine data is missing
  if (!med || !med.name) return null;

  return (
    <>
      <div className="px-6 pb-5 pt-0 border-t border-slate-100 mt-1">
        {!activeReminder ? (
          /* No reminder set yet */
          <button
            onClick={() => setShowModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 mt-4 text-sm font-semibold text-teal-600 border border-teal-200 rounded-xl hover:bg-teal-50 hover:border-teal-400 transition-all"
          >
            <Bell size={15} /> Set Reminder
          </button>
        ) : (
          /* Reminder is active */
          <div className="mt-4 space-y-2.5">
            {/* Countdown row */}
            <div className="flex items-center justify-between bg-teal-50 border border-teal-100 rounded-xl px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-teal-500" />
                <span className="text-xs text-slate-600 font-medium">{activeReminder.time}</span>
              </div>
              <Countdown time={activeReminder.time} taken={!!activeReminder.taken} />
            </div>

            {/* Action row */}
            <div className="flex gap-2">
              {!activeReminder.taken ? (
                <>
                  <button
                    onClick={markTaken}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-xl hover:bg-green-100 transition-colors"
                  >
                    <Check size={13} /> Taken
                  </button>
                  <button
                    onClick={snooze5min}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 transition-colors"
                  >
                    <RefreshCw size={13} /> +5 min
                  </button>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-green-600 bg-green-50 border border-green-200 rounded-xl">
                  <Check size={13} /> Done for today
                </div>
              )}
              <button
                onClick={() => setShowModal(true)}
                title="Edit reminder"
                className="px-3 py-2 text-slate-500 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <AlarmClock size={13} />
              </button>
              <button
                onClick={deleteReminder}
                title="Delete reminder"
                className="px-3 py-2 text-red-400 bg-red-50 border border-red-100 rounded-xl hover:bg-red-100 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <ReminderModal
          med={med}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}
    </>
  );
}
