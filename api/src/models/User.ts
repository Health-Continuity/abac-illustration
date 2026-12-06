import mongoose from "mongoose";

/**
 * There is no password and no token here. The demo picks a user with a
 * header, because authentication is not what this illustration is about --
 * authorisation after a successful login is.
 */
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  role: { type: String, required: true },
  /** Set for clinical logins only; non-clinical staff attend nobody. */
  provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  department_id: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
});

export default mongoose.model("User", userSchema);
