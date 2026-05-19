import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { HttpError } from "./error-handler.js";

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(HttpError(401, "Unauthorized"));
    if (!roles.includes(req.user.role)) return next(HttpError(403, "Akses ditolak"));
    next();
  };
}
