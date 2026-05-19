import type { Request } from "express";
import { HttpError } from "../middleware/error-handler.js";

export function requireParamId(req: Request): string {
  const raw = req.params.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (!id || typeof id !== "string") {
    throw HttpError(400, "Parameter ID tidak valid");
  }
  return id;
}
