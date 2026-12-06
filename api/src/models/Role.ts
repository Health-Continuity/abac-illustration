import mongoose from "mongoose";

/**
 * A permission answers one question: may this role perform this action on
 * this kind of resource. That is a boolean, and it is the whole of what
 * `authorize` can decide.
 *
 * `conditions` are a different kind of claim. They do not narrow *whether*
 * you may act, they narrow *which rows* you may act on -- and a boolean
 * check has no way to express that. Keeping them here, next to the thing
 * that cannot enforce them, is the point of this illustration.
 */
const permissionSchema = new mongoose.Schema(
  {
    resource: { type: String, required: true, enum: ["patient"] },
    actions: [{ type: String, enum: ["read", "write", "create", "delete"] }],
    conditions: {
      /** Patients assigned to me -- resolvable: Visit.attendingProvider. */
      own_patients_only: { type: Boolean, default: false },
      /** Patients at my department -- resolvable: Patient.department. */
      own_department_only: { type: Boolean, default: false },
      /**
       * Patients at my branch -- NOT resolvable here. No model records a
       * branch, so this condition cannot be evaluated either way. It is
       * declared on purpose, to show the third state: a rule the data model
       * cannot answer, which must be reported rather than treated as
       * satisfied.
       */
      own_branch_only: { type: Boolean, default: false },
    },
  },
  { _id: false },
);

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    enum: ["admin", "doctor", "nurse", "receptionist"],
  },
  display_name: { type: String, required: true },
  permissions: [permissionSchema],
});

export default mongoose.model("Role", roleSchema);
