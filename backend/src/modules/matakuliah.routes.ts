import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";
import { cacheGet, cacheSet, CACHE_KEYS } from "../cache/redis.js";

export const matakuliahRouter = Router();

matakuliahRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const cached = await cacheGet<unknown>(CACHE_KEYS.MK_LIST);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      return res.json(cached);
    }
    const list = await prisma.mataKuliah.findMany({
      where: { aktif: true },
      orderBy: { kode: "asc" },
    });
    await cacheSet(CACHE_KEYS.MK_LIST, list, 300);
    res.setHeader("X-Cache", "MISS");
    res.json(list);
  }),
);
