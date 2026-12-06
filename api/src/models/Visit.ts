import mongoose from "mongoose";

/**
 * The assignment that makes a patient "mine": I am the attending provider
 * on one of their visits. Authorship of a note is deliberately NOT a route
 * in -- writing about someone once is a fact about the past, not a claim
 * that they are mine to open today.
 */
const visitSchema = new mongoose.Schema({
  patient_id: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  attending_provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  opened_at: { type: Date, default: Date.now },
});

export default mongoose.model("Visit", visitSchema);
