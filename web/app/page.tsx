"use client";

import { useCallback, useEffect, useState } from "react";

import { PermissionGuard } from "@/components/PermissionGuard";
import { RawPanel } from "@/components/RawPanel";
import {
  fetchDemoUsers,
  fetchMe,
  fetchMyIds,
  fetchPatients,
  setMode,
  type Me,
  type Patient,
  type ScopeHeaders,
} from "@/lib/api";

const MODES = ["off", "observe", "enforce"] as const;

export default function Page() {
  const [users, setUsers] = useState<{ email: string; name: string; role: string }[]>([]);
  const [user, setUser] = useState("doctor@demo.test");
  const [mode, setModeState] = useState<string>("off");
  const [me, setMe] = useState<Me | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [scope, setScope] = useState<ScopeHeaders | null>(null);
  const [myIds, setMyIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDemoUsers().then(setUsers).catch(() => setError("Cannot reach the API on :4000."));
  }, []);

  const load = useCallback(async () => {
    try {
      const [meBody, list, ids] = await Promise.all([
        fetchMe(user),
        fetchPatients(user),
        fetchMyIds(user),
      ]);
      setMe(meBody);
      setPatients(list.patients);
      setScope(list.scope);
      setMyIds(ids);
      setError(null);
    } catch {
      setError("Cannot reach the API on :4000. Run `pnpm dev:api`.");
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeMode = async (next: string) => {
    await setMode(next);
    setModeState(next);
    await load();
  };

  // The client-side filter. This is the anti-pattern the demo is built around:
  // the UI knows which records are "mine" (it asked an endpoint that resolves
  // ownership correctly) and filters the list for display. The screen is now
  // right, and the boundary is nowhere.
  //
  // A role whose conditions say nothing about ownership has nothing to filter
  // on, so it displays whatever arrived.
  const scoped = me?.permissions.some((p) => p.conditions?.own_patients_only);
  const visible = scoped ? patients.filter((p) => myIds.includes(p._id)) : patients;

  return (
    <main className="mx-auto flex h-screen max-w-7xl flex-col gap-4 p-6">
      <header>
        <h1 className="text-xl font-bold tracking-tight">Gating the UI is not access control</h1>
        <p className="mt-1 text-sm text-slate-600">
          The interface below is correctly permission-gated. Watch the panel on the right.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-500">Signed in as</span>
          <select
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            onChange={(event) => setUser(event.target.value)}
            value={user}
          >
            {users.map((u) => (
              <option key={u.email} value={u.email}>
                {u.name} — {u.role}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-slate-500">Server-side scoping</span>
          <div className="flex gap-1">
            {MODES.map((m) => (
              <button
                className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
                  mode === m
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white hover:bg-slate-50"
                }`}
                key={m}
                onClick={() => void changeMode(m)}
                type="button"
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="ml-auto flex gap-2">
          {/* Genuine permission gating: only a role with these actions sees them. */}
          <PermissionGuard
            action="write"
            fallback={<span className="text-xs text-slate-400">no write permission</span>}
            me={me}
            resource="patient"
          >
            <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm" type="button">
              Edit
            </button>
          </PermissionGuard>
          <PermissionGuard action="delete" me={me} resource="patient">
            <button className="rounded-md border border-rose-300 px-3 py-1.5 text-sm text-rose-700" type="button">
              Delete
            </button>
          </PermissionGuard>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</p>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Records</h2>
            <span className="text-xs text-slate-500">
              {me?.display_name}
              {scoped ? " · scoped to records assigned to me" : ""}
            </span>
          </div>
          <ul className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-auto">
            {visible.map((p) => (
              <li
                className="flex items-baseline justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm"
                key={p._id}
              >
                <span className="font-medium">{p.name}</span>
                <span className="font-mono text-xs text-slate-500">
                  {p.mrn} · {p.status}
                </span>
              </li>
            ))}
            {visible.length === 0 && (
              <li className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
                Nothing to show.
              </li>
            )}
          </ul>
        </section>

        <RawPanel patients={patients} scope={scope} shown={visible.length} />
      </div>
    </main>
  );
}
