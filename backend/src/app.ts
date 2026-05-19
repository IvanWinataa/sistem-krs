import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { authenticate } from "./middleware/auth.js";
import { requireRole } from "./middleware/require-role.js";
import { authRouter } from "./modules/auth.routes.js";
import { adminRouter } from "./modules/admin.routes.js";
import { matakuliahRouter } from "./modules/matakuliah.routes.js";
import { krsMahasiswaRouter } from "./modules/krs-mahasiswa.routes.js";
import { krsDosenRouter } from "./modules/krs-dosen.routes.js";

const app = express();

app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json());

app.use(
  "/api/v1/auth/login",
  rateLimit({ windowMs: 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false }),
);

app.use("/api/v1/auth", authRouter);

app.use("/api/v1/admin", authenticate, requireRole("ADMIN"), adminRouter);

app.use("/api/v1/mata-kuliah", authenticate, matakuliahRouter);

app.use("/api/v1/mahasiswa/krs", authenticate, requireRole("MAHASISWA"), krsMahasiswaRouter);

app.use("/api/v1/dosen/krs", authenticate, requireRole("DOSEN"), krsDosenRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use(errorHandler);

export { app };
