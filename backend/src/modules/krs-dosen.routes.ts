import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { KrsStatus } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";
import { HttpError } from "../middleware/error-handler.js";
import { requireParamId } from "../utils/route-params.js";
import { cacheDel, CACHE_KEYS } from "../cache/redis.js";

export const krsDosenRouter = Router();

function statusWhere(query: unknown): Pick<Prisma.KrsWhereInput, "status"> | Record<string, never> {
  if (typeof query !== "string" || query.length === 0) {
    return { status: KrsStatus.DIAJUKAN };
  }
  if (query === "SEMUA") return {};
  if ((Object.keys(KrsStatus) as string[]).includes(query)) {
    return { status: query as KrsStatus };
  }
  return { status: KrsStatus.DIAJUKAN };
}

krsDosenRouter.get(
  "/bimbingan",
  asyncHandler(async (req, res) => {
    const dosenId = req.user!.dosenId!;
    const statusClause = statusWhere(req.query.status);

    const list = await prisma.krs.findMany({
      where: {
        ...statusClause,
        mahasiswa: { dosenPembimbingId: dosenId },
      },
      orderBy: [{ diajukanAt: "desc" }, { updatedAt: "desc" }],
      include: {
        mahasiswa: { select: { id: true, nim: true, nama: true, semester: true, programStudi: true } },
        items: { include: { mataKuliah: true } },
        diprosesOleh: { select: { id: true, nama: true } },
      },
    });
    res.json(list);
  }),
);

const prosesSchema = z.object({
  decision: z.enum(["SETUJUI", "TOLAK"]),
  catatan: z.string().max(2000).optional(),
});

krsDosenRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const dosenId = req.user!.dosenId!;
    const body = prosesSchema.parse(req.body);

    const krs = await prisma.krs.findFirst({
      where: {
        id: requireParamId(req),
        mahasiswa: { dosenPembimbingId: dosenId },
      },
    });
    if (!krs) throw HttpError(404, "KRS tidak ditemukan atau bukan mahasiswa bimbingan Anda");

    if (krs.status !== "DIAJUKAN") {
      throw HttpError(400, "KRS tidak dalam status diajukan");
    }

    const nextStatus = body.decision === "SETUJUI" ? "DISETUJUI" : ("DITOLAK" as const);

    const updated = await prisma.krs.update({
      where: { id: krs.id },
      data: {
        status: nextStatus,
        diprosesAt: new Date(),
        diprosesOlehId: dosenId,
        catatanDosen:
          body.decision === "TOLAK"
            ? (body.catatan ?? "Perlu revisi.")
            : body.catatan && body.catatan.length > 0
              ? body.catatan
              : null,
      },
      include: {
        mahasiswa: { select: { nim: true, nama: true } },
        items: { include: { mataKuliah: true } },
        diprosesOleh: { select: { nama: true } },
      },
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.json(updated);
  }),
);
