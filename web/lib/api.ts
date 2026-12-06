export const API = process.env.NEXT_PUBLIC_API ?? "http://localhost:4000";

export type Patient = {
  _id: string;
  mrn: string;
  name: string;
  status: string;
  department_id: string;
};

export type Permission = {
  resource: string;
  actions: string[];
  conditions: Record<string, boolean>;
};

export type Me = { role: string; display_name: string; permissions: Permission[] };

export type ScopeHeaders = {
  mode: string;
  filterApplied: string;
  filterComputed: string;
  unenforceable: string;
  rowsReturned: string;
};

const headers = (user: string) => ({ "x-demo-user": user });

export const fetchMe = async (user: string): Promise<Me> => {
  const res = await fetch(`${API}/api/me`, { headers: headers(user), cache: "no-store" });
  return res.json();
};

/** Returns the body *and* what the boundary did, so the UI can show both. */
export const fetchPatients = async (
  user: string,
): Promise<{ patients: Patient[]; scope: ScopeHeaders }> => {
  const res = await fetch(`${API}/api/patients`, { headers: headers(user), cache: "no-store" });
  const body = await res.json();
  return {
    patients: body.patients ?? [],
    scope: {
      mode: res.headers.get("x-abac-mode") ?? "?",
      filterApplied: res.headers.get("x-abac-filter-applied") ?? "?",
      filterComputed: res.headers.get("x-abac-filter-computed") ?? "{}",
      unenforceable: res.headers.get("x-abac-unenforceable") ?? "none",
      rowsReturned: res.headers.get("x-abac-rows-returned") ?? "?",
    },
  };
};

export const fetchMyIds = async (user: string): Promise<string[]> => {
  const res = await fetch(`${API}/api/patients/mine-ids`, {
    headers: headers(user),
    cache: "no-store",
  });
  const body = await res.json();
  return body.ids ?? [];
};

export const fetchDemoUsers = async (): Promise<
  { email: string; name: string; role: string }[]
> => {
  const res = await fetch(`${API}/api/demo/users`, { cache: "no-store" });
  return (await res.json()).users ?? [];
};

export const setMode = async (mode: string) => {
  await fetch(`${API}/api/demo/mode`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode }),
  });
};
