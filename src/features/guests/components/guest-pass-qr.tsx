/**
 * Purpose: Render a scannable QR code canvas for a guest_pass with download, share, and copy actions.
 * Inputs: qrCode string, guestName, unitName, and localized labels.
 * Outputs: Client-side QR code display and sharing controls (e.g. for Telegram).
 */

'use client';

import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

export interface GuestPassQrLabels {
  qrLabel: string;
  downloadQr: string;
  shareQr: string;
  copyCode: string;
  codeCopied: string;
  shareText: string;
}

interface GuestPassQrProps {
  qrCode: string;
  guestName: string;
  unitName: string;
  labels: GuestPassQrLabels;
}

/**
 * Renders a guest_pass QR code with PNG download, native share, and copy-code buttons.
 * @param props - Pass QR payload, display context, and i18n labels.
 * @returns Interactive QR code card.
 */
export function GuestPassQr({ qrCode, guestName, unitName, labels }: GuestPassQrProps) {
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const getCanvas = (): HTMLCanvasElement | null => {
    return canvasWrapperRef.current?.querySelector('canvas') ?? null;
  };

  const handleDownload = () => {
    const canvas = getCanvas();
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `ediflow-qr-${qrCode}.png`;
    link.click();
  };

  const handleShare = async () => {
    const canvas = getCanvas();
    if (!canvas || typeof navigator === 'undefined' || !navigator.share) {
      handleDownload();
      return;
    }

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `ediflow-qr-${qrCode}.png`, { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: labels.shareText,
            text: `${labels.shareText}: ${guestName} (${unitName}) - ${qrCode}`,
            files: [file],
          });
        } else {
          await navigator.share({
            title: labels.shareText,
            text: `${labels.shareText}: ${guestName} (${unitName}) - ${qrCode}`,
          });
        }
      } catch {
        // User cancelled the native share dialog; no action needed.
      }
    }, 'image/png');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in insecure contexts.
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-border bg-surface-subtle p-6 text-center">
      <p className="text-xs uppercase text-muted-foreground">{labels.qrLabel}</p>

      <div
        ref={canvasWrapperRef}
        className="rounded-lg bg-white p-4 shadow-sm"
      >
        <QRCodeCanvas
          value={qrCode}
          size={600}
          level="M"
          includeMargin
          style={{ width: 200, height: 200 }}
        />
      </div>

      <p className="font-mono text-base font-semibold tracking-wider text-foreground">
        {qrCode}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleDownload}
          className="rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background transition hover:opacity-90"
        >
          {labels.downloadQr}
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="rounded-md border border-border bg-surface-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-subtle"
        >
          {labels.shareQr}
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-md border border-border bg-surface-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-subtle"
        >
          {copied ? labels.codeCopied : labels.copyCode}
        </button>
      </div>
    </div>
  );
}
