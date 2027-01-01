/**
 * Purpose: Modal form to register a guest and issue a QR visit pass, then navigate to its detail page.
 * Inputs: propertyId, route segment, selectable units, and localized labels.
 * Outputs: Interactive Invite button, modal dialog, and redirect to /guests/[passId].
 */

'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  GUEST_AGE_RANGES,
  GUEST_BUILDS,
  GUEST_GENDERS,
  GUEST_HEIGHT_RANGES,
  GUEST_PASS_TYPE,
  type GuestAgeRange,
  type GuestBuild,
  type GuestGender,
  type GuestHeightRange,
  type GuestPassType,
} from '@/lib/constants/guests';
import { createGuestPassAction } from '@/features/guests/actions';

export interface SelectableUnit {
  id: string;
  name: string;
}

export interface InviteGuestModalLabels {
  button: string;
  heading: string;
  unitLabel: string;
  firstNameLabel: string;
  docNumLabel: string;
  passTypeLabel: string;
  maxGuestsLabel: string;
  companionsLabel: string;
  companionPlaceholder: string;
  addCompanion: string;
  removeCompanion: string;
  companionsLockedHint: string;
  validFromLabel: string;
  validToLabel: string;
  physicalDescHeading: string;
  showPhysicalDesc: string;
  hidePhysicalDesc: string;
  genderLabel: string;
  ageRangeLabel: string;
  heightRangeLabel: string;
  buildLabel: string;
  genders: Record<string, string>;
  ageRanges: Record<string, string>;
  heightRanges: Record<string, string>;
  builds: Record<string, string>;
  submit: string;
  cancel: string;
  passTypes: Record<string, string>;
}

interface InviteGuestModalProps {
  propertyId: string;
  segment: string;
  units: SelectableUnit[];
  labels: InviteGuestModalLabels;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formats a person name in Title Case while preserving spaces as the user types.
 */
function toTitleCase(value: string): string {
  return value.replace(/(^|\s)(\p{L})/gu, (_, space: string, char: string) => space + char.toUpperCase());
}

/**
 * Renders the Invite button and modal form to issue a new guest_pass.
 * @param props - Property identifiers, available units, and i18n labels.
 * @returns Button and conditional modal overlay.
 */
export function InviteGuestModal({
  propertyId,
  segment,
  units,
  labels,
}: InviteGuestModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const [unitId, setUnitId] = useState(units[0]?.id ?? '');
  const [firstName, setFirstName] = useState('');
  const [docNum, setDocNum] = useState('');
  const [passType, setPassType] = useState<GuestPassType>(GUEST_PASS_TYPE.SINGLE_USE);
  const [maxGuests, setMaxGuests] = useState(1);
  const [companions, setCompanions] = useState<string[]>([]);
  const [companionInput, setCompanionInput] = useState('');
  const [validFrom, setValidFrom] = useState(() => toLocalDateTimeInput(now));
  const [validTo, setValidTo] = useState(() => toLocalDateTimeInput(tomorrow));

  const [showPhysicalDesc, setShowPhysicalDesc] = useState(false);
  const [gender, setGender] = useState<GuestGender>('unspecified');
  const [ageRange, setAgeRange] = useState<GuestAgeRange>('26_35');
  const [heightRange, setHeightRange] = useState<GuestHeightRange>('medium');
  const [build, setBuild] = useState<GuestBuild>('average');

  const maxCompanions = Math.max(0, maxGuests - 1);
  const companionsUnlocked = maxGuests > 1;

  const handleAddCompanion = () => {
    const formatted = toTitleCase(companionInput.trim());
    if (!formatted || companions.length >= maxCompanions) return;
    setCompanions((prev) => [...prev, formatted]);
    setCompanionInput('');
  };

  const handleRemoveCompanion = (index: number) => {
    setCompanions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMaxGuestsChange = (value: number) => {
    const next = Math.max(1, value || 1);
    setMaxGuests(next);
    const allowed = next - 1;
    if (companions.length > allowed) {
      setCompanions((prev) => prev.slice(0, allowed));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors([]);

    const companionsNote =
      companionsUnlocked && companions.length > 0 ? companions.join(', ') : undefined;

    const result = await createGuestPassAction(propertyId, {
      unitId,
      firstName: toTitleCase(firstName.trim()),
      docNum: docNum.trim() || undefined,
      physicalDescription: docNum.trim()
        ? undefined
        : { gender, ageRange, heightRange, build },
      passType,
      maxGuests,
      companionsNote,
      validFrom,
      validTo,
    });

    setSubmitting(false);

    if (!result.ok || !result.passId) {
      setErrors(result.errors ?? ['pass_create_failed']);
      return;
    }

    setOpen(false);
    router.push(`/properties/${segment}/guests/${result.passId}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={units.length === 0}
        className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50"
      >
        {labels.button}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-surface-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-lg font-semibold text-foreground">{labels.heading}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-sm text-muted-foreground hover:text-foreground"
                aria-label={labels.cancel}
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="guest-unit"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.unitLabel}
                </label>
                <select
                  id="guest-unit"
                  required
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guest-name"
                    className="block text-xs font-medium uppercase text-muted-foreground"
                  >
                    {labels.firstNameLabel}
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(toTitleCase(e.target.value))}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label
                    htmlFor="guest-doc"
                    className="block text-xs font-medium uppercase text-muted-foreground"
                  >
                    {labels.docNumLabel}
                  </label>
                  <input
                    id="guest-doc"
                    type="text"
                    value={docNum}
                    onChange={(e) => setDocNum(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              {!docNum.trim() ? (
                <div className="rounded-md border border-dashed border-border bg-surface-subtle p-3">
                  <button
                    type="button"
                    onClick={() => setShowPhysicalDesc((prev) => !prev)}
                    className="flex w-full items-center justify-between text-left text-xs font-medium text-foreground"
                  >
                    <span>{labels.physicalDescHeading}</span>
                    <span className="ml-2 underline">
                      {showPhysicalDesc ? labels.hidePhysicalDesc : labels.showPhysicalDesc}
                    </span>
                  </button>

                  {showPhysicalDesc ? (
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="guest-gender"
                          className="block text-xs uppercase text-muted-foreground"
                        >
                          {labels.genderLabel}
                        </label>
                        <select
                          id="guest-gender"
                          value={gender}
                          onChange={(e) => setGender(e.target.value as GuestGender)}
                          className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                        >
                          {GUEST_GENDERS.map((g) => (
                            <option key={g} value={g}>
                              {labels.genders[g] ?? g}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="guest-age"
                          className="block text-xs uppercase text-muted-foreground"
                        >
                          {labels.ageRangeLabel}
                        </label>
                        <select
                          id="guest-age"
                          value={ageRange}
                          onChange={(e) => setAgeRange(e.target.value as GuestAgeRange)}
                          className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                        >
                          {GUEST_AGE_RANGES.map((a) => (
                            <option key={a} value={a}>
                              {labels.ageRanges[a] ?? a}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="guest-height"
                          className="block text-xs uppercase text-muted-foreground"
                        >
                          {labels.heightRangeLabel}
                        </label>
                        <select
                          id="guest-height"
                          value={heightRange}
                          onChange={(e) => setHeightRange(e.target.value as GuestHeightRange)}
                          className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                        >
                          {GUEST_HEIGHT_RANGES.map((h) => (
                            <option key={h} value={h}>
                              {labels.heightRanges[h] ?? h}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="guest-build"
                          className="block text-xs uppercase text-muted-foreground"
                        >
                          {labels.buildLabel}
                        </label>
                        <select
                          id="guest-build"
                          value={build}
                          onChange={(e) => setBuild(e.target.value as GuestBuild)}
                          className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                        >
                          {GUEST_BUILDS.map((b) => (
                            <option key={b} value={b}>
                              {labels.builds[b] ?? b}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guest-type"
                    className="block text-xs font-medium uppercase text-muted-foreground"
                  >
                    {labels.passTypeLabel}
                  </label>
                  <select
                    id="guest-type"
                    value={passType}
                    onChange={(e) => setPassType(e.target.value as GuestPassType)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value={GUEST_PASS_TYPE.SINGLE_USE}>
                      {labels.passTypes.single_use ?? 'single_use'}
                    </option>
                    <option value={GUEST_PASS_TYPE.RECURRING}>
                      {labels.passTypes.recurring ?? 'recurring'}
                    </option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="guest-max"
                    className="block text-xs font-medium uppercase text-muted-foreground"
                  >
                    {labels.maxGuestsLabel}
                  </label>
                  <input
                    id="guest-max"
                    type="number"
                    min={1}
                    required
                    value={maxGuests}
                    onChange={(e) => handleMaxGuestsChange(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="guest-companion-input"
                  className="block text-xs font-medium uppercase text-muted-foreground"
                >
                  {labels.companionsLabel}
                </label>

                {!companionsUnlocked ? (
                  <p className="text-xs text-muted-foreground">{labels.companionsLockedHint}</p>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        id="guest-companion-input"
                        type="text"
                        value={companionInput}
                        disabled={companions.length >= maxCompanions}
                        onChange={(e) => setCompanionInput(toTitleCase(e.target.value))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCompanion();
                          }
                        }}
                        placeholder={labels.companionPlaceholder}
                        className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={handleAddCompanion}
                        disabled={!companionInput.trim() || companions.length >= maxCompanions}
                        className="rounded-md border border-border bg-surface-card px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-subtle disabled:opacity-50"
                      >
                        {labels.addCompanion}
                      </button>
                    </div>

                    {companions.length > 0 ? (
                      <ul className="space-y-1">
                        {companions.map((name, idx) => (
                          <li
                            key={`${name}-${idx}`}
                            className="flex items-center justify-between rounded-md bg-surface-subtle px-3 py-1.5 text-sm text-foreground"
                          >
                            <span>{name}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCompanion(idx)}
                              className="text-xs text-muted-foreground underline hover:text-foreground"
                            >
                              {labels.removeCompanion}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guest-from"
                    className="block text-xs font-medium uppercase text-muted-foreground"
                  >
                    {labels.validFromLabel}
                  </label>
                  <input
                    id="guest-from"
                    type="datetime-local"
                    required
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label
                    htmlFor="guest-to"
                    className="block text-xs font-medium uppercase text-muted-foreground"
                  >
                    {labels.validToLabel}
                  </label>
                  <input
                    id="guest-to"
                    type="datetime-local"
                    required
                    value={validTo}
                    onChange={(e) => setValidTo(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              {errors.length > 0 ? (
                <p className="rounded-md bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
                  {errors.join(', ')}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-border bg-surface-card px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-subtle"
                >
                  {labels.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
                >
                  {labels.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
