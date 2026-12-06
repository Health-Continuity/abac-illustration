"use client";

import type { Me } from "@/lib/api";

/**
 * Renders its children only if the signed-in role may perform `action` on
 * `resource`.
 *
 * This component is correct. It does what it says, it is easy to review, and
 * it is the reason the bug survives: a screen built from these looks locked
 * down, and nothing about it touches what the server actually returns.
 */
export function PermissionGuard({
  me,
  resource,
  action,
  children,
  fallback = null,
}: {
  me: Me | null;
  resource: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const permission = me?.permissions.find((p) => p.resource === resource);
  const allowed = permission?.actions.includes(action) ?? false;

  return <>{allowed ? children : fallback}</>;
}
