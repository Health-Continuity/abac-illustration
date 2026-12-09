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
  const unevaluable = scope.unenforceable !== "none";
  const filtered = scope.filterApplied === "yes";

  // Three things can be true, and only one of them is good news. Keying the
  // verdict on the row counts alone was itself an instance of this article's
  // bug: when a role filters nothing on the client the counts agree, and a
  // panel that reads only those two numbers calls an absent boundary a
  // present one.
  const verdict = leaking
    ? {
        tone: "bg-rose-50 text-rose-900",
        line: `${returned - shown} records reached the browser that the screen does not show.`,
      }
    : unevaluable
      ? {
          tone: "bg-amber-50 text-amber-900",
          line: "The counts agree, but a declared condition could not be evaluated. Rows are not restricted by it.",
        }
      : filtered
        ? {
            tone: "bg-emerald-50 text-emerald-900",
            line: "The screen and the response agree, and the filter went into the query.",
          }
        : {
            tone: "bg-amber-50 text-amber-900",
            line: "No filter was applied. The counts agree only because this role filters nothing on the client.",
          };

  return (
    <aside className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold">What the API actually returned</h2>

      <div className={`mt-3 rounded-lg px-3 py-2 text-sm ${verdict.tone}`}>
        <span className="font-mono text-lg font-bold">{shown}</span> shown in the UI ·{" "}
        <span className="font-mono text-lg font-bold">{returned}</span> in the response
        <p className="mt-1 text-xs opacity-80">{verdict.line}</p>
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
