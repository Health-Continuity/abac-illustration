import mongoose from "mongoose";

const patientSchema = new mongoose.Schema({
  mrn: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  status: { type: String, enum: ["inpatient", "outpatient", "discharged"], required: true },
  department_id: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
});

export default mongoose.model("Patient", patientSchema);
