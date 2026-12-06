import type { NextFunction, Request, Response } from "express";

import User from "../models/User.js";
import type { AuthorizedUser } from "../services/authorize.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthorizedUser;
    }
  }
}

/**
 * Stands in for a verified token. The demo picks a user by email from a
 * header; a real system would verify a JWT and read the same fields off it.
 * Authentication is not what this illustration is about, and faking it here
 * keeps the authorisation path identical to the real one.
 */
export const demoAuth = async (req: Request, res: Response, next: NextFunction) => {
  const email = req.header("x-demo-user");
  if (!email) {
    res.status(401).json({ error: "Missing x-demo-user header" });
    return;
  }

  const user = await User.findOne({ email }).lean();
  if (!user) {
    res.status(401).json({ error: `No such demo user: ${email}` });
    return;
  }

  req.user = {
    _id: String(user._id),
    role: user.role,
    provider_id: user.provider_id ? String(user.provider_id) : null,
    department_id: user.department_id ? String(user.department_id) : null,
  };
  next();
};
