import Role from "../models/Role.js";

export interface AuthorizedUser {
  _id: string;
  role: string;
  provider_id?: string | null;
  department_id?: string | null;
}

/**
 * May this user perform this action on this resource type at all?
 *
 * This is the only question this function can answer, and it is a boolean.
 * It is correct as far as it goes. The mistake the illustration is about is
 * believing it goes further than it does: a `true` here says nothing
 * whatever about *which rows* the caller may see.
 */
export const checkPermission = async (
  user: AuthorizedUser,
  resource: string,
  action: string,
): Promise<boolean> => {
  const role = await Role.findOne({ name: user.role }).lean();
  if (!role) return false;

  const permission = role.permissions?.find((p) => p.resource === resource);
  if (!permission) return false;

  return ((permission.actions ?? []) as string[]).includes(action);
};

/** What the client is told it may do. Drives the UI's guards. */
export const permissionsFor = async (user: AuthorizedUser) => {
  const role = await Role.findOne({ name: user.role }).lean();
  return {
    role: user.role,
    display_name: role?.display_name ?? user.role,
    permissions: (role?.permissions ?? []).map((p) => ({
      resource: p.resource,
      actions: p.actions ?? [],
      conditions: p.conditions ?? {},
    })),
  };
};
