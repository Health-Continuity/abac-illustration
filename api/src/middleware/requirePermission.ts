import type { NextFunction, Request, Response } from "express";

import { checkPermission } from "../services/authorize.js";

/**
 * Route-level enforcement: may you call this endpoint at all.
 *
 * This is necessary and not sufficient. It is the layer that people mistake
 * for access control -- it passes, the handler runs, and the handler is where
 * "which rows" either happens or quietly does not.
 */
export const requirePermission =
  (resource: string, action: string) =>
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    if (!(await checkPermission(req.user, resource, action))) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    next();
  };
