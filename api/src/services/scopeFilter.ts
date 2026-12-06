import mongoose from "mongoose";

import Patient from "../models/Patient.js";
import Role from "../models/Role.js";
import Visit from "../models/Visit.js";
import type { AuthorizedUser } from "./authorize.js";

export interface ScopeDecision {
  /** False when the user may not touch this resource at all. */
  allowed: boolean;
  /** A query filter to AND into the query. `{}` imposes no restriction. */
  filter: Record<string, unknown>;
  /**
   * Conditions the role declares that could not be evaluated against this
   * data model. Never silently empty-as-if-satisfied: a caller that ignores
   * this is back to claiming a boundary that is not enforced.
   */
  unenforceable: string[];
}

/**
 * A filter that matches nothing.
 *
 * Used when a restriction applies but the user has nothing to be scoped to.
 * A receptionist under `own_patients_only` has no patients of their own, and
 * the honest answer is an empty result -- not every patient.
 */
const MATCH_NOTHING = { _id: { $in: [] as mongoose.Types.ObjectId[] } };

const strictScoping = () => process.env.ABAC_STRICT_SCOPING === "1";

const combine = (restrictions: Record<string, unknown>[]): Record<string, unknown> => {
  if (restrictions.length === 0) return {};
  if (restrictions.length === 1) return restrictions[0]!;
  return { $and: restrictions };
};

/** Patients with a visit this provider is attending. */
const patientIdsFor = async (providerId: mongoose.Types.ObjectId) => {
  const visits = await Visit.find({ attending_provider_id: providerId })
    .select("patient_id")
    .lean();
  return visits.map((v) => v.patient_id);
};

/**
 * Returns a **filter**, not a verdict.
 *
 * This is the piece that a boolean permission check cannot be. Use it
 * alongside `checkPermission`, never instead of it: that answers "may you do
 * this at all", this answers "to which rows".
 */
export const scopeFilter = async (
  user: AuthorizedUser,
  resource: string,
  action: string,
): Promise<ScopeDecision> => {
  const role = await Role.findOne({ name: user.role }).lean();
  const permission = role?.permissions?.find((p) => p.resource === resource);

  if (!permission || !((permission.actions ?? []) as string[]).includes(action)) {
    return { allowed: false, filter: MATCH_NOTHING, unenforceable: [] };
  }

  const conditions = (permission.conditions ?? {}) as Record<string, boolean>;
  const restrictions: Record<string, unknown>[] = [];
  const unenforceable: string[] = [];

  if (conditions.own_patients_only) {
    if (!user.provider_id) {
      // Not a clinical login: no queue, so no patients of their own.
      restrictions.push(MATCH_NOTHING);
    } else {
      const ids = await patientIdsFor(new mongoose.Types.ObjectId(user.provider_id));
      restrictions.push({ _id: { $in: ids } });
    }
  }

  if (conditions.own_department_only) {
    if (!user.department_id) {
      restrictions.push(MATCH_NOTHING);
    } else {
      restrictions.push({
        department_id: new mongoose.Types.ObjectId(user.department_id),
      });
    }
  }

  if (conditions.own_branch_only) {
    // Nothing here records a branch. We cannot answer this either way, so we
    // say so. Under strict scoping an unanswerable rule denies; otherwise it
    // is reported and the other restrictions still apply.
    unenforceable.push("own_branch_only");
    if (strictScoping()) restrictions.push(MATCH_NOTHING);
  }

  return { allowed: true, filter: combine(restrictions), unenforceable };
};

/** Only used by the demo endpoints, to show the row count a mode would give. */
export const countWithFilter = (filter: Record<string, unknown>) =>
  Patient.countDocuments(filter);

export default scopeFilter;
