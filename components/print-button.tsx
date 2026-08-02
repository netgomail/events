"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-md border border-border-subtle bg-surface px-3 py-1 text-sm text-muted hover:border-accent hover:text-accent"
    >
      Печать
    </button>
  );
}
