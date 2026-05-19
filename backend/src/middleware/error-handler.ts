import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Validasi gagal", details: err.flatten() },
    });
  }
  const message = err instanceof Error ? err.message : "Terjadi kesalahan";
  const status =
    typeof (err as Error & { status?: number }).status === "number"
      ? (err as Error & { status: number }).status
      : 500;
  console.error(err);
  return res.status(status).json({ error: { code: "INTERNAL", message } });
}

export function HttpError(status: number, message: string) {
  const e = new Error(message) as Error & { status: number };
  e.status = status;
  return e;
}
