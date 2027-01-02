"use client";

import { useEffect, useId, useRef, useState } from "react";

export function CopyPageLink({ label, disabled, parameters }: {
  label: string;
  disabled?: boolean;
  parameters?: Record<string, string>;
}) {
  const [result, setResult] = useState<{ url: string; copied: boolean }>();
  const fallbackInput = useRef<HTMLInputElement>(null);
  const statusId = useId();

  useEffect(() => {
    if (result && !result.copied) fallbackInput.current?.focus();
  }, [result]);

  async function copyLink() {
    const link = new URL(window.location.href);
    for (const [name, value] of Object.entries(parameters ?? {})) link.searchParams.set(name, value);
    const url = link.href;
    try {
      await navigator.clipboard.writeText(url);
      setResult({ url, copied: true });
    } catch {
      setResult({ url, copied: false });
    }
  }

  return (
    <div>
      <button type="button" onClick={copyLink} disabled={disabled}
        className="rounded-lg border border-emerald-800 px-3 py-2 text-sm font-medium text-emerald-900 disabled:opacity-50">
        {label}
      </button>
      <p id={statusId} aria-live="polite" className="text-xs text-stone-700">
        {result && (result.copied
          ? "Enlace copiado."
          : "No se pudo copiar automáticamente. Puedes seleccionar y copiar el enlace que aparece a continuación.")}
      </p>
      {result && !result.copied && (
        <div className="mt-2">
          <label htmlFor={statusId + "-link"} className="block text-xs text-stone-700">
            Selecciona y copia este enlace
          </label>
          <input ref={fallbackInput} id={statusId + "-link"} readOnly value={result.url}
            aria-describedby={statusId} onFocus={(event) => event.target.select()}
            className="mt-1 w-full rounded border border-stone-300 px-2 py-1" />
        </div>
      )}
    </div>
  );
}
