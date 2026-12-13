"use client";

import { PrinterIcon } from "@/components/icons";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="control no-print"
      aria-label="Печать"
      title="Печать"
    >
      <PrinterIcon className="size-4.5" />
      <span className="hidden sm:inline">Печать</span>
    </button>
  );
}
