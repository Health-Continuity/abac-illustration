import type { Request, Response } from "express";

import Patient from "../models/Patient.js";
import { resolveScope, withId } from "../services/scopeEnforcement.js";

/**
 * Demo instrumentation. The body stays exactly what a real API would send;
 * these headers let the browser show what the boundary did or did not do.
 */
const describeScope = (
  res: Response,
  scope: Awaited<ReturnType<typeof resolveScope>>,
  rows: number,
) => {
  res.setHeader("X-ABAC-Mode", scope.mode);
  res.setHeader("X-ABAC-Filter-Applied", Object.keys(scope.filter).length > 0 ? "yes" : "no");
  res.setHeader("X-ABAC-Filter-Computed", JSON.stringify(scope.computed));
  res.setHeader("X-ABAC-Unenforceable", scope.unenforceable.join(",") || "none");
  res.setHeader("X-ABAC-Rows-Returned", String(rows));
};

export const getAllPatients = async (req: Request, res: Response) => {
  const scope = await resolveScope(req.user!, "patient", "read");
  if (!scope.allowed) {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }

  // The whole illustration is in this one line. Under `off` and `observe`,
  // `scope.filter` is `{}` -- so this is `Patient.find({})`, every row in the
  // collection, returned to a caller the UI is busy pretending is restricted.
  const patients = await Patient.find(scope.filter).sort({ mrn: 1 }).lean();

  describeScope(res, scope, patients.length);
  res.json({ patients });
};

export const getPatient = async (req: Request, res: Response) => {
  const scope = await resolveScope(req.user!, "patient", "read");
  if (!scope.allowed) {
    res.status(403).json({ error: "Insufficient permissions" });
    return;
  }

  const patient = await Patient.findOne(withId(scope.filter, req.params.id!)).lean();

  describeScope(res, scope, patient ? 1 : 0);

  // 404, not 403. A 403 says "this record exists and you may not see it",
  // which discloses precisely what the scoping hides. Merging the scope and
  // the id into one query makes the two cases identical to the caller by
  // construction, rather than by remembering to conflate them at each site.
  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json({ patient });
};
