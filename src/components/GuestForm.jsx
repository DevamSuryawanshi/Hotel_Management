import React, { useEffect, useState } from 'react';
import { Plus, Trash2, UserPlus, Users, AlertCircle } from 'lucide-react';

export function GuestForm({
  savedGuests = [],
  initialGuests = [],
  onSaveGuests,
  onSaveCompanionToProfile,
  onBack,
  submitting,
  disabled,
}) {
  const [selectedGuests, setSelectedGuests] = useState(initialGuests);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('30');
  const [newGender, setNewGender] = useState('Female');
  const [alsoSaveToProfile, setAlsoSaveToProfile] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialGuests.length > 0) {
      setSelectedGuests(initialGuests);
    }
  }, [initialGuests]);

  const toggleSavedGuest = (companion) => {
    setErrorMsg('');
    const exists = selectedGuests.some(
      (g) => g.name.trim().toLowerCase() === companion.name.trim().toLowerCase()
    );
    if (exists) {
      setSelectedGuests((prev) =>
        prev.filter(
          (g) => g.name.trim().toLowerCase() !== companion.name.trim().toLowerCase()
        )
      );
    } else {
      setSelectedGuests((prev) => [
        ...prev,
        {
          id: companion.id,
          name: companion.name,
          age: companion.age,
          gender: companion.gender,
        },
      ]);
    }
  };

  const handleAddNewGuest = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = newName.trim();
    if (!trimmed) {
      setErrorMsg('Please enter the guest’s full name.');
      return;
    }
    const ageNum = Number(newAge);
    if (Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      setErrorMsg('Please enter a valid age between 1 and 120.');
      return;
    }

    const dup = selectedGuests.some(
      (g) => g.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) {
      setErrorMsg(
        `HTTP 400 Validation: Guest "${trimmed}" is already attached to this booking. Duplicate names per user are rejected.`
      );
      return;
    }

    let createdId = `tmp-${Date.now()}`;
    if (alsoSaveToProfile && onSaveCompanionToProfile) {
      try {
        const saved = await onSaveCompanionToProfile({
          name: trimmed,
          age: ageNum,
          gender: newGender,
          idType: 'Aadhaar / Passport',
        });
        createdId = saved.id;
      } catch (err) {
        // Still allow attaching if saved list already had name, or surface exact HTTP 400 error
        setErrorMsg(err.message);
        return;
      }
    }

    setSelectedGuests((prev) => [
      ...prev,
      { id: createdId, name: trimmed, age: ageNum, gender: newGender },
    ]);
    setNewName('');
    setNewAge('30');
  };

  const handleRemoveGuest = (name) => {
    setSelectedGuests((prev) => prev.filter((g) => g.name !== name));
  };

  const handleProceed = () => {
    setErrorMsg('');
    if (selectedGuests.length === 0) {
      setErrorMsg('Attach or add at least one guest before proceeding to checkout.');
      return;
    }
    onSaveGuests(selectedGuests);
  };

  return (
    <div className="space-y-6">
      {/* Saved Companions */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-forest" />
          <h3 className="text-sm font-semibold text-ink">
            Select Saved Guest Companions
          </h3>
        </div>

        {savedGuests.length === 0 ? (
          <p className="text-xs text-slate-muted p-3 rounded border border-hairline bg-alabaster">
            No saved companions yet. Add a guest below.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedGuests.map((comp) => {
              const checked = selectedGuests.some(
                (g) => g.name.trim().toLowerCase() === comp.name.trim().toLowerCase()
              );
              return (
                <button
                  key={comp.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleSavedGuest(comp)}
                  className={`text-left p-3 rounded border transition-ui flex items-center justify-between gap-2 ${
                    checked
                      ? 'border-forest bg-forest/5 text-ink'
                      : 'border-hairline bg-surface hover:bg-alabaster text-ink'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{comp.name}</p>
                    <p className="text-xs text-slate-muted">
                      {comp.age} yrs · {comp.gender}
                    </p>
                  </div>
                  <span
                    className={`w-5 h-5 rounded border flex items-center justify-center text-xs font-mono ${
                      checked
                        ? 'bg-forest border-forest text-white'
                        : 'border-hairline bg-alabaster text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Add New Guest Form */}
      <section className="p-4 rounded border border-hairline bg-alabaster/70 space-y-3">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-forest" />
          <h3 className="text-sm font-semibold text-ink">Add Another Guest</h3>
        </div>
        <form onSubmit={handleAddNewGuest} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label htmlFor="guest-name" className="block text-xs font-medium text-slate-muted mb-1">
              Full Name (Unique per user)
            </label>
            <input
              id="guest-name"
              type="text"
              disabled={disabled}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Devika Kulkarni"
              className="w-full rounded border border-hairline bg-surface px-3 py-2 text-sm text-ink"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="guest-age" className="block text-xs font-medium text-slate-muted mb-1">
              Age
            </label>
            <input
              id="guest-age"
              type="number"
              min={1}
              max={120}
              disabled={disabled}
              value={newAge}
              onChange={(e) => setNewAge(e.target.value)}
              className="w-full rounded border border-hairline bg-surface px-3 py-2 text-sm font-mono text-ink"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="guest-gender" className="block text-xs font-medium text-slate-muted mb-1">
              Gender
            </label>
            <select
              id="guest-gender"
              disabled={disabled}
              value={newGender}
              onChange={(e) => setNewGender(e.target.value)}
              className="w-full rounded border border-hairline bg-surface px-3 py-2 text-sm text-ink"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Non-binary">Non-binary</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={disabled}
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded border border-forest text-forest bg-surface text-xs font-semibold hover:bg-forest hover:text-white transition-ui"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </form>

        <label className="inline-flex items-center gap-2 text-xs text-slate-muted cursor-pointer">
          <input
            type="checkbox"
            checked={alsoSaveToProfile}
            onChange={(e) => setAlsoSaveToProfile(e.target.checked)}
            className="rounded border-hairline text-forest"
          />
          <span>Save this guest to my profile companions (enforces duplicate-name check)</span>
        </label>
      </section>

      {/* Selected Guests List */}
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
          Attached to This Reservation ({selectedGuests.length})
        </h3>
        {selectedGuests.length === 0 ? (
          <p className="text-xs text-slate-muted">No guests attached yet.</p>
        ) : (
          <ul className="divide-y divide-hairline border border-hairline rounded bg-surface">
            {selectedGuests.map((g) => (
              <li
                key={g.name}
                className="px-3.5 py-2.5 flex items-center justify-between text-sm"
              >
                <div>
                  <span className="font-medium text-ink">{g.name}</span>
                  <span className="text-xs text-slate-muted ml-2">
                    ({g.age} yrs · {g.gender})
                  </span>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemoveGuest(g.name)}
                  aria-label={`Remove ${g.name}`}
                  className="p-1 text-slate-muted hover:text-rose-700 transition-ui"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 p-3 rounded border border-rose-200 bg-rose-50 text-xs text-rose-900 font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="px-4 py-2 rounded border border-hairline text-sm font-medium text-ink hover:bg-alabaster transition-ui"
          >
            ← Back to Hold Overview
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          disabled={disabled || submitting}
          onClick={handleProceed}
          className="px-5 py-2.5 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover disabled:opacity-50 transition-ui"
        >
          {submitting ? 'Saving Guests...' : 'Confirm Guests & Continue to Payment →'}
        </button>
      </div>
    </div>
  );
}
