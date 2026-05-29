'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { resolveUploadUrl } from '@/lib/uploadUrl';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

type MemberPhotoFieldProps = {
  existingPhotoUrl?: string | null;
  onFileChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
  disabled?: boolean;
};

export function MemberPhotoField({
  existingPhotoUrl,
  onFileChange,
  onRemoveExisting,
  disabled,
}: MemberPhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const existingResolved = resolveUploadUrl(existingPhotoUrl);
  const displaySrc = preview ?? existingResolved;

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function clearSelection() {
    const hadPreview = Boolean(preview);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setError(null);
    onFileChange(null);
    if (inputRef.current) inputRef.current.value = '';
    if (!hadPreview && existingResolved) onRemoveExisting?.();
  }

  function handleFile(file: File | null) {
    if (!file) {
      clearSelection();
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      onFileChange(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Photo must be 5 MB or smaller.');
      onFileChange(null);
      return;
    }
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    onFileChange(file);
  }

  return (
    <div className="space-y-2">
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Profile photo</span>
      <div className="flex flex-col sm:flex-row items-start gap-4">
        <div
          className={cn(
            'relative h-24 w-24 rounded-full border-2 border-dashed border-[var(--border)] bg-slate-50 dark:bg-white/5 overflow-hidden shrink-0 flex items-center justify-center',
            displaySrc && 'border-solid',
          )}
        >
          {displaySrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={displaySrc} alt="" className="h-full w-full object-cover" />
          ) : (
            <Camera className="h-8 w-8 text-slate-400" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            disabled={disabled}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-50"
          >
            {displaySrc ? 'Change photo' : 'Choose photo'}
          </button>
          {(preview || existingResolved) && (
            <button
              type="button"
              disabled={disabled}
              onClick={clearSelection}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" /> Remove
            </button>
          )}
          <p className="text-xs text-slate-500">JPEG, PNG, WebP, or GIF · max 5 MB · stored on server</p>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      </div>
    </div>
  );
}
