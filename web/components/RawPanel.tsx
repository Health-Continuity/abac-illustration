"use client";

import type { Patient, ScopeHeaders } from "@/lib/api";

const Row = ({ label, value, alarm }: { label: string; value: string; alarm?: boolean }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 py-1.5 last:border-0">
    <span className="text-xs font-medium text-slate-500">{label}</span>
    <span className={`font-mono text-xs ${alarm ? "font-bold text-rose-600" : "text-slate-800"}`}>
      {value}
    </span>
  </div>
);

export function RawPanel({
  scope,
  patients,
  shown,
}: {
  scope: ScopeHeaders | null;
  patients: Patient[];
  shown: number;
}) {
  if (!scope) return null;

  const returned = patients.length;
  const leaking = returned > shown;

  return (
    <aside className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold">What the API actually returned</h2>

      <div
        className={`mt-3 rounded-lg px-3 py-2 text-sm ${
          leaking ? "bg-rose-50 text-rose-900" : "bg-emerald-50 text-emerald-900"
        }`}
      >
        <span className="font-mono text-lg font-bold">{shown}</span> shown in the UI ·{" "}
        <span className="font-mono text-lg font-bold">{returned}</span> in the response
        <p className="mt-1 text-xs opacity-80">
          {leaking
            ? `${returned - shown} records reached the browser that the screen does not show.`
            : "The screen and the response agree. The boundary is in the query."}
        </p>
      </div>

      <div className="mt-3">
        <Row label="X-ABAC-Mode" value={scope.mode} />
        <Row label="Filter applied to query" value={scope.filterApplied} alarm={scope.filterApplied === "no"} />
        <Row label="Filter that was computed" value={scope.filterComputed} />
        <Row
          label="Unenforceable conditions"
          value={scope.unenforceable}
          alarm={scope.unenforceable !== "none"}
        />
        <Row label="Rows returned" value={scope.rowsReturned} />
      </div>

      <h3 className="mt-4 text-xs font-semibold text-slate-500">Response body</h3>
      <pre className="mt-1 min-h-0 flex-1 overflow-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
        {JSON.stringify(
          patients.map((p) => ({ mrn: p.mrn, name: p.name, status: p.status })),
          null,
          1,
        )}
      </pre>
    </aside>
  );
}
