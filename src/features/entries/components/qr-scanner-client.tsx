/**
 * Purpose: Interactive camera and manual QR scanner for reception check-ins (SCR-02).
 * Inputs: propertyId and localized labels for scanner controls, pass summary, and error reasons.
 * Outputs: Client UI that decodes QR codes, validates passes, and records entry_log records.
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  confirmQrEntryAction,
  validateQrPassAction,
  type ValidatedQrPassSummary,
} from '@/features/entries/actions';

export interface QrScannerLabels {
  startCamera: string;
  stopCamera: string;
  cameraError: string;
  manualLabel: string;
  manualPlaceholder: string;
  validateButton: string;
  validating: string;
  scanAnother: string;
  allowedTitle: string;
  deniedTitle: string;
  guestLabel: string;
  unitLabel: string;
  typeLabel: string;
  statusLabel: string;
  validityLabel: string;
  docNumLabel: string;
  docNumPlaceholder: string;
  noteLabel: string;
  notePlaceholder: string;
  confirmEntry: string;
  confirming: string;
  entryRecorded: string;
  recordError: string;
  passTypes: Record<string, string>;
  statuses: Record<string, string>;
  reasons: Record<string, string>;
}

interface QrScannerClientProps {
  propertyId: string;
  labels: QrScannerLabels;
}

const READER_ELEMENT_ID = 'ediflow-qr-reader';

/**
 * Renders the camera QR scanner with manual input fallback and check-in confirmation.
 * @param props - Property UUID and localized UI strings.
 * @returns Interactive scanner panel.
 */
export function QrScannerClient({ propertyId, labels }: QrScannerClientProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handlingScanRef = useRef(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [validating, setValidating] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const [result, setResult] = useState<{
    ok: boolean;
    reason?: string;
    pass?: ValidatedQrPassSummary;
  } | null>(null);

  const [docNum, setDocNum] = useState('');
  const [note, setNote] = useState('');
  const [recorded, setRecorded] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      // Ignore cleanup errors when camera is already stopped.
    }
    scannerRef.current = null;
    setCameraActive(false);
  }, []);

  const handleReset = useCallback(() => {
    setResult(null);
    setManualCode('');
    setDocNum('');
    setNote('');
    setRecorded(false);
    setConfirmError(null);
    handlingScanRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      handlingScanRef.current = false;
      void stopCamera();
    };
  }, [stopCamera]);

  const handleValidate = useCallback(
    async (code: string) => {
      const trimmed = code.trim();
      if (!trimmed) return;
      setValidating(true);
      setRecorded(false);
      setConfirmError(null);
      setResult(null);

      const response = await validateQrPassAction(propertyId, trimmed);
      setResult(response);
      setValidating(false);
    },
    [propertyId]
  );

  const startCamera = async () => {
    setCameraError(null);
    setResult(null);
    setRecorded(false);
    handlingScanRef.current = false;
    try {
      const scanner = new Html5Qrcode(READER_ELEMENT_ID, { verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          disableFlip: false,
        },
        (decodedText) => {
          if (handlingScanRef.current) return;
          handlingScanRef.current = true;
          void stopCamera();
          setManualCode(decodedText);
          void handleValidate(decodedText);
        },
        () => {
          // Ignore per-frame decode misses.
        }
      );
      setCameraActive(true);
    } catch {
      scannerRef.current = null;
      setCameraActive(false);
      setCameraError(labels.cameraError);
    }
  };

  const handleConfirm = async () => {
    if (!result?.pass) return;
    setConfirming(true);
    setConfirmError(null);
    const response = await confirmQrEntryAction(
      propertyId,
      result.pass.passId,
      docNum,
      note
    );
    setConfirming(false);

    if (response.ok) {
      setRecorded(true);
    } else {
      const message =
        (response.reason && labels.reasons[response.reason]) || labels.recordError;
      setConfirmError(message);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-border bg-surface-card p-6">
        <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-md bg-surface-subtle">
          <div id={READER_ELEMENT_ID} className="w-full" />
          {cameraActive ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-48 w-48 rounded-lg border-2 border-emerald-400/80">
                <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
            </div>
          ) : null}
        </div>

        {cameraError ? (
          <p className="rounded-md bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {cameraError}
          </p>
        ) : null}

        <div className="flex justify-center">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90"
            >
              {labels.startCamera}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="rounded-md border border-border bg-surface-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-subtle"
            >
              {labels.stopCamera}
            </button>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-surface-card p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleValidate(manualCode);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="manual-qr-code"
              className="block text-xs font-medium uppercase text-muted-foreground"
            >
              {labels.manualLabel}
            </label>
            <input
              id="manual-qr-code"
              type="text"
              autoComplete="off"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={labels.manualPlaceholder}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground"
            />
          </div>
          <button
            type="submit"
            disabled={validating || !manualCode.trim()}
            className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50"
          >
            {validating ? labels.validating : labels.validateButton}
          </button>
        </form>
      </section>

      {result ? (
        <section
          className={`space-y-4 rounded-lg border p-6 ${
            recorded || result.ok
              ? 'border-emerald-500/40 bg-emerald-500/5'
              : 'border-red-500/40 bg-red-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              {recorded
                ? labels.entryRecorded
                : result.ok
                  ? labels.allowedTitle
                  : labels.deniedTitle}
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-foreground underline hover:opacity-75"
            >
              {labels.scanAnother}
            </button>
          </div>

          {!result.ok && result.reason ? (
            <p className="text-sm text-red-600 dark:text-red-400">
              {labels.reasons[result.reason] ?? result.reason}
            </p>
          ) : null}

          {result.pass ? (
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase text-muted-foreground">{labels.guestLabel}</dt>
                <dd className="font-medium text-foreground">{result.pass.guestName}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-muted-foreground">{labels.unitLabel}</dt>
                <dd className="font-medium text-foreground">{result.pass.unitName}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-muted-foreground">{labels.typeLabel}</dt>
                <dd className="font-medium text-foreground">
                  {labels.passTypes[result.pass.passType] ?? result.pass.passType}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-muted-foreground">{labels.statusLabel}</dt>
                <dd className="font-medium text-foreground">
                  {labels.statuses[result.pass.status] ?? result.pass.status}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase text-muted-foreground">{labels.validityLabel}</dt>
                <dd className="text-foreground">
                  {new Date(result.pass.validFrom).toLocaleString()} —{' '}
                  {new Date(result.pass.validTo).toLocaleString()}
                </dd>
              </div>
            </dl>
          ) : null}

          {result.ok && !recorded && result.pass ? (
            <div className="space-y-3 border-t border-border pt-4">
              {!result.pass.guestHasDocNum ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="qr-doc-num"
                      className="block text-xs uppercase text-muted-foreground"
                    >
                      {labels.docNumLabel}
                    </label>
                    <input
                      id="qr-doc-num"
                      type="text"
                      value={docNum}
                      onChange={(e) => setDocNum(e.target.value)}
                      placeholder={labels.docNumPlaceholder}
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="qr-exception-note"
                      className="block text-xs uppercase text-muted-foreground"
                    >
                      {labels.noteLabel}
                    </label>
                    <input
                      id="qr-exception-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={labels.notePlaceholder}
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                </div>
              ) : null}

              {confirmError ? (
                <p className="text-sm text-red-600 dark:text-red-400">{confirmError}</p>
              ) : null}

              <button
                type="button"
                disabled={confirming}
                onClick={() => void handleConfirm()}
                className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {confirming ? labels.confirming : labels.confirmEntry}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
