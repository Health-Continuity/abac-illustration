import cors from "cors";
import express from "express";

import { connect } from "./db.js";
import {
  getAllPatients,
  getMyPatientIds,
  getPatient,
} from "./controllers/patientController.js";
import { demoAuth } from "./middleware/demoAuth.js";
import { requirePermission } from "./middleware/requirePermission.js";
import { permissionsFor } from "./services/authorize.js";
import { scopingMode, setDemoMode, type ScopingMode } from "./services/scopeEnforcement.js";
import { seed } from "./seed.js";
import User from "./models/User.js";

const app = express();
app.use(cors({ exposedHeaders: [
  "X-ABAC-Mode",
  "X-ABAC-Filter-Applied",
  "X-ABAC-Filter-Computed",
  "X-ABAC-Unenforceable",
  "X-ABAC-Rows-Returned",
] }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, scoping: scopingMode() });
});

/** The demo's login picker. */
app.get("/api/demo/users", async (_req, res) => {
  const users = await User.find().select("email name role").sort({ role: 1 }).lean();
  res.json({ users });
});

/** DEMO ONLY -- see setDemoMode. An enforcement switch over HTTP is not a pattern to copy. */
app.post("/api/demo/mode", (req, res) => {
  const mode = req.body?.mode as ScopingMode;
  if (!["off", "observe", "enforce"].includes(mode)) {
    res.status(400).json({ error: "mode must be off | observe | enforce" });
    return;
  }
  setDemoMode(mode);
  res.json({ mode });
});

/** What the client is allowed to do -- the UI's guards read this. */
app.get("/api/me", demoAuth, async (req, res) => {
  res.json(await permissionsFor(req.user!));
});

app.get("/api/patients", demoAuth, requirePermission("patient", "read"), getAllPatients);
app.get("/api/patients/mine-ids", demoAuth, requirePermission("patient", "read"), getMyPatientIds);
app.get("/api/patients/:id", demoAuth, requirePermission("patient", "read"), getPatient);

const port = Number(process.env.PORT ?? 4000);

const start = async () => {
  const uri = await connect();
  const counts = await seed();
  console.log(`[api] mongo ${uri}`);
  console.log(`[api] seeded ${counts.patients} patients, ${counts.attending} attended by the doctor`);
  console.log(`[api] ABAC_SCOPING=${scopingMode()}`);
  app.listen(port, () => console.log(`[api] listening on http://localhost:${port}`));
};

start().catch((error) => {
  console.error("[api] failed to start", error);
  process.exit(1);
});
