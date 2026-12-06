import mongoose from "mongoose";

import Department from "./models/Department.js";
import Patient from "./models/Patient.js";
import Role from "./models/Role.js";
import User from "./models/User.js";
import Visit from "./models/Visit.js";
import { ROLES } from "./data/roles.js";

/**
 * Every name and condition below is invented. Nothing here comes from a real
 * record -- this is a public repository attached to an article.
 */
const FIRST = ["Amara", "Brian", "Chloe", "Daniel", "Esther", "Felix", "Grace", "Hassan",
  "Imani", "Joseph", "Kendi", "Lucas", "Maria", "Noah", "Otieno", "Priya",
  "Quentin", "Rose", "Samuel", "Tanya"];
const LAST = ["Achieng", "Brooks", "Chen", "Dube", "Ellis", "Farah", "Gitonga", "Haruna",
  "Ibrahim", "Jensen", "Kamau", "Lopez", "Mwangi", "Njoroge", "Omondi", "Patel"];

const pick = <T>(list: readonly T[], i: number) => list[i % list.length]!;

export const seed = async () => {
  await Promise.all([
    Role.deleteMany({}),
    User.deleteMany({}),
    Patient.deleteMany({}),
    Visit.deleteMany({}),
    Department.deleteMany({}),
  ]);

  await Role.insertMany(ROLES);

  const [ward, outpatients] = await Department.insertMany([
    { name: "Ward A" },
    { name: "Outpatients" },
  ]);

  // 40 patients, split across two departments.
  const patients = await Patient.insertMany(
    Array.from({ length: 40 }, (_, i) => ({
      mrn: `MRN-${String(i + 1).padStart(4, "0")}`,
      name: `${pick(FIRST, i)} ${pick(LAST, i * 7)}`,
      status: i % 5 === 0 ? "discharged" : i % 2 === 0 ? "inpatient" : "outpatient",
      department_id: i % 2 === 0 ? ward!._id : outpatients!._id,
    })),
  );

  const doctor = await User.create({
    email: "doctor@demo.test",
    name: "Dr Ada Mwende",
    role: "doctor",
    department_id: ward!._id,
  });
  // A provider is their own provider record in this reduced model.
  doctor.provider_id = doctor._id as mongoose.Types.ObjectId;
  await doctor.save();

  await User.create([
    { email: "admin@demo.test", name: "Sam Admin", role: "admin" },
    { email: "nurse@demo.test", name: "Nurse Joy Wafula", role: "nurse", department_id: ward!._id },
    { email: "reception@demo.test", name: "Pat Front-Desk", role: "receptionist" },
  ]);

  // The doctor is attending 6 of the 40. That ratio is the article's image:
  // a UI showing 6 while the response carries 40.
  await Visit.insertMany(
    patients.slice(0, 6).map((p) => ({
      patient_id: p._id,
      attending_provider_id: doctor._id,
    })),
  );

  return { patients: patients.length, attending: 6 };
};
