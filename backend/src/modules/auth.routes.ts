import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { env } from "../config/env.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import type { Role } from "@prisma/client";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: body.email },
      include: { mahasiswa: { select: { id: true } }, dosen: { select: { id: true } } },
    });
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      return res.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Email atau kata sandi salah" },
      });
    }
    const payload = {
      sub: user.id,
      role: user.role,
      mahasiswaId: user.mahasiswa?.id,
      dosenId: user.dosen?.id,
    };
    const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] };
    const token = jwt.sign(payload, env.JWT_SECRET, options);
    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role as Role,
        mahasiswaId: user.mahasiswa?.id ?? null,
        dosenId: user.dosen?.id ?? null,
      },
    });
  }),
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        role: true,
        mahasiswa: { select: { id: true, nim: true, nama: true } },
        dosen: { select: { id: true, nidn: true, nama: true } },
      },
    });
    res.json(user);
  }),
);

export { router as authRouter };
