import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { AuthUser } from "../types/auth.js";
import { prisma } from "../db/prisma.js";
import type { Role } from "@prisma/client";
import { asyncHandler } from "../utils/async-handler.js";

type JwtPayload = {
  sub: string;
  role: Role;
  mahasiswaId?: string;
  dosenId?: string;
};

export const authenticate = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const hdr = req.headers.authorization;
  const token = hdr?.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Token diperlukan" } });
  }
  const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
  const full = await buildAuthUser(decoded.sub);
  req.user = full;
  next();
});

export async function buildAuthUser(userId: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, mahasiswa: { select: { id: true } }, dosen: { select: { id: true } } },
  });
  if (!user) {
    const e = Object.assign(new Error("User tidak ditemukan"), { status: 404 });
    throw e;
  }
  return {
    id: user.id,
    role: user.role,
    mahasiswaId: user.mahasiswa?.id,
    dosenId: user.dosen?.id,
  };
}

/* noop */