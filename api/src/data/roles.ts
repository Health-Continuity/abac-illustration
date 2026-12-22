/**
 * Four roles, one resource. A production system would typically have more
 * roles and resources; one resource keeps the scoping visible, and nothing
 * about the shape problem needs that scale.
 */
export const ROLES = [
  {
    name: "admin",
    display_name: "Administrator",
    permissions: [
      {
        resource: "patient",
        actions: ["read", "write", "create", "delete"],
        conditions: {},
      },
    ],
  },
  {
    name: "doctor",
    display_name: "Attending doctor",
    permissions: [
      {
        resource: "patient",
        actions: ["read", "write"],
        // "My patients" means my queue: a visit where I am the attending
        // provider. Resolvable, and resolved -- see scopeFilter.
        conditions: { own_patients_only: true },
      },
    ],
  },
  {
    name: "nurse",
    display_name: "Ward nurse",
    permissions: [
      {
        resource: "patient",
        actions: ["read"],
        conditions: { own_department_only: true },
      },
    ],
  },
  {
    name: "receptionist",
    display_name: "Receptionist",
    permissions: [
      {
        resource: "patient",
        actions: ["read"],
        // Declared, and impossible to evaluate: nothing in this data model
        // records a branch. This is the third state the demo exists to show.
        conditions: { own_branch_only: true },
      },
    ],
  },
] as const;
