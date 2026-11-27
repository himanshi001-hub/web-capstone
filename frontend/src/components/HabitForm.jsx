import { useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';

const EMOJIS = ['🏃', '📚', '💧', '🧘', '🏋️', '✍️', '🥗', '😴', '🎸', '🧹', '💊', '🚴', '🌿', '🎯', '☀️', '🦷'];
const COLORS = ['#2e7d62', '#4361ee', '#e4572e', '#f08a24', '#7b5ea7', '#17a2b8', '#d6336c', '#5c677d'];

export default function HabitForm({ habit, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(habit);
  const [form, setForm] = useState({
    name: habit?.name || '',
    description: habit?.description || '',
    emoji: habit?.emoji || EMOJIS[0],
    color: habit?.color || COLORS[0],
    frequency: habit?.frequency || 'daily',
    target: habit?.target || 3,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...form, target: form.frequency === 'daily' ? 1 : Number(form.target) };
      const data = editing
        ? await api(`/habits/${habit.id}`, { method: 'PUT', body })
        : await api('/habits', { method: 'POST', body });
      toast.success(editing ? 'Habit updated' : 'Habit created – go get it! 🌱');
      onSaved(data.habit);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit habit' : 'New habit'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label className="field">
          <span>Name</span>
          <input
            className="input"
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            placeholder="e.g. Morning run"
            maxLength={60}
            autoFocus
            required
          />
        </label>

        <label className="field">
          <span>Description <em>(optional)</em></span>
          <input
            className="input"
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            placeholder="Why does this matter to you?"
            maxLength={200}
          />
        </label>

        <div className="field">
          <span>Icon</span>
          <div className="picker">
            {EMOJIS.map((em) => (
              <button
                type="button"
                key={em}
                className={`pick ${form.emoji === em ? 'selected' : ''}`}
                onClick={() => set('emoji')(em)}
                aria-label={`Icon ${em}`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Colour</span>
          <div className="picker">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                className={`swatch ${form.color === c ? 'selected' : ''}`}
                style={{ background: c }}
                onClick={() => set('color')(c)}
                aria-label={`Colour ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="field">
          <span>How often?</span>
          <div className="segmented">
            {['daily', 'weekly'].map((f) => (
              <button
                type="button"
                key={f}
                className={form.frequency === f ? 'active' : ''}
                onClick={() => set('frequency')(f)}
              >
                {f === 'daily' ? 'Every day' : 'Some days a week'}
              </button>
            ))}
          </div>
        </div>

        {form.frequency === 'weekly' && (
          <div className="field">
            <span>Target</span>
            <div className="stepper">
              <button type="button" onClick={() => set('target')(Math.max(1, form.target - 1))} aria-label="Fewer">−</button>
              <strong>{form.target}× per week</strong>
              <button type="button" onClick={() => set('target')(Math.min(7, form.target + 1))} aria-label="More">+</button>
            </div>
          </div>
        )}

        {error && <div className="alert error">{error}</div>}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create habit'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
