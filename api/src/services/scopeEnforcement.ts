import { scopeFilter } from "./scopeFilter.js";
import type { AuthorizedUser } from "./authorize.js";

export type ScopingMode = "off" | "observe" | "enforce";

/**
 * | mode      | filter computed | filter applied |
 * |-----------|-----------------|----------------|
 * | off       | no              | no             |
 * | observe   | yes             | **no**         |
 * | enforce   | yes             | yes            |
 *
 * `off` is the default, and an unrecognised value is also `off`: a misspelled
 * `enfroce` must not fail open into enforcement, and must not fail closed
 * into hiding every row either.
 *
 * `observe` exists so logs can be read against real traffic before rows start
 * disappearing. Going straight from nothing to `enforce` on a dataset whose
 * assignments are incomplete is how a security fix locks people out of
 * records they need and gets rolled back in a hurry.
 */
const parseMode = (raw: string | undefined): ScopingMode =>
  raw === "observe" || raw === "enforce" ? raw : "off";

/**
 * DEMO ONLY. In production this comes from the environment and should not be
 * switchable at runtime -- an enforcement switch reachable over HTTP is its
 * own vulnerability. It is mutable here so the article's third scene is a
 * button rather than a restart.
 */
let demoOverride: ScopingMode | null = null;
export const setDemoMode = (mode: ScopingMode) => {
  demoOverride = mode;
};
export const scopingMode = (): ScopingMode =>
  demoOverride ?? parseMode(process.env.ABAC_SCOPING);

export interface ResolvedScope {
  allowed: boolean;
  /**
   * The filter to AND into the query. `{}` under `off` and `observe`, because
   * neither applies one -- read `computed` to see what `enforce` would use.
   */
  filter: Record<string, unknown>;
  /** What scopeFilter returned, regardless of mode. */
  computed: Record<string, unknown>;
  unenforceable: string[];
  mode: ScopingMode;
}

/** Remembers which gaps have been reported, so this logs once, not per request. */
const reported = new Set<string>();

/**
 * Controllers go through this rather than calling `scopeFilter` directly,
 * because this is what consumes `unenforceable`. A decision object whose
 * `unenforceable` nobody reads is the same failure as no boundary at all,
 * one layer up.
 */
export const resolveScope = async (
  user: AuthorizedUser,
  resource: string,
  action: string,
): Promise<ResolvedScope> => {
  const mode = scopingMode();

  if (mode === "off") {
    return { allowed: true, filter: {}, computed: {}, unenforceable: [], mode };
  }

  const decision = await scopeFilter(user, resource, action);

  for (const condition of decision.unenforceable) {
    const key = `${resource}:${condition}`;
    if (!reported.has(key)) {
      reported.add(key);
      console.warn(
        `[abac] ${resource}: condition "${condition}" is declared by role ` +
          `"${user.role}" but cannot be evaluated against this data model. ` +
          `Rows are NOT restricted by it.`,
      );
    }
  }

  return {
    allowed: decision.allowed,
    filter: mode === "enforce" ? decision.filter : {},
    computed: decision.filter,
    unenforceable: decision.unenforceable,
    mode,
  };
};

/**
 * For by-id lookups. Never `{ _id: id, ...filter }`: a scope filter can
 * itself be keyed on `_id`, and a spread silently keeps one of the two.
 */
export const withId = (filter: Record<string, unknown>, id: string) => {
  const byId = { _id: id };
  if (Object.keys(filter).length === 0) return byId;
  return { $and: [filter, byId] };
};

export const resetScopeReports = () => reported.clear();
