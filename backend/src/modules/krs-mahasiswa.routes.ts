import { Router } from "express";
import { SemesterType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";
import { HttpError } from "../middleware/error-handler.js";
import { requireParamId } from "../utils/route-params.js";
import { cacheDel, CACHE_KEYS } from "../cache/redis.js";

export const krsMahasiswaRouter = Router();

const tahunSemester = z.object({
  tahunAjaran: z.string().min(9).max(12),
  semester: z.nativeEnum(SemesterType),
});

krsMahasiswaRouter.get(
  "/current",
  asyncHandler(async (req, res) => {
    const mId = req.user!.mahasiswaId!;
    const q = tahunSemester.parse({
      tahunAjaran: req.query.tahunAjaran,
      semester: req.query.semester,
    });
    let krs = await prisma.krs.findUnique({
      where: {
        mahasiswaId_tahunAjaran_semester: {
          mahasiswaId: mId,
          tahunAjaran: q.tahunAjaran,
          semester: q.semester,
        },
      },
      include: { items: { include: { mataKuliah: true } }, mahasiswa: { select: { nama: true, nim: true } } },
    });
    if (!krs) {
      krs = await prisma.krs.create({
        data: {
          mahasiswaId: mId,
          tahunAjaran: q.tahunAjaran,
          semester: q.semester,
          status: "DRAFT",
        },
        include: { items: { include: { mataKuliah: true } }, mahasiswa: { select: { nama: true, nim: true } } },
      });
    }
    res.json(krs);
  }),
);

const itemsBody = z.object({
  mataKuliahIds: z.array(z.string()),
});

krsMahasiswaRouter.put(
  "/:id/items",
  asyncHandler(async (req, res) => {
    const mId = req.user!.mahasiswaId!;
    const body = itemsBody.parse(req.body);
    const krs = await prisma.krs.findFirst({
      where: { id: requireParamId(req), mahasiswaId: mId },
    });
    if (!krs) throw HttpError(404, "KRS tidak ditemukan");
    if (krs.status !== "DRAFT") throw HttpError(400, "Hanya KRS berstatus draft yang dapat diubah");
    const ids = [...new Set(body.mataKuliahIds)];
    const mk = await prisma.mataKuliah.findMany({ where: { id: { in: ids }, aktif: true } });
    if (mk.length !== ids.length) throw HttpError(400, "Ada mata kuliah tidak valid atau tidak aktif");

    await prisma.$transaction(async (tx) => {
      await tx.krsItem.deleteMany({ where: { krsId: krs.id } });
      await tx.krsItem.createMany({
        data: ids.map((mataKuliahId) => ({ krsId: krs.id, mataKuliahId })),
      });
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    const full = await prisma.krs.findUnique({
      where: { id: krs.id },
      include: { items: { include: { mataKuliah: true } } },
    });
    res.json(full);
  }),
);

krsMahasiswaRouter.post(
  "/:id/ajukan",
  asyncHandler(async (req, res) => {
    const mId = req.user!.mahasiswaId!;
    const krs = await prisma.krs.findFirst({
      where: { id: requireParamId(req), mahasiswaId: mId },
      include: { items: true, mahasiswa: { select: { dosenPembimbingId: true } } },
    });
    if (!krs) throw HttpError(404, "KRS tidak ditemukan");
    if (krs.status !== "DRAFT") throw HttpError(400, "KRS sudah diajukan atau diproses");
    if (krs.items.length === 0) throw HttpError(400, "Tambahkan minimal satu mata kuliah");
    if (!krs.mahasiswa.dosenPembimbingId) throw HttpError(400, "Anda belum memiliki DPA. Hubungi admin.");
    const updated = await prisma.krs.update({
      where: { id: krs.id },
      data: {
        status: "DIAJUKAN",
        diajukanAt: new Date(),
        catatanDosen: null,
        diprosesAt: null,
        diprosesOlehId: null,
      },
      include: { items: { include: { mataKuliah: true } } },
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.json(updated);
  }),
);

krsMahasiswaRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const mId = req.user!.mahasiswaId!;
    const list = await prisma.krs.findMany({
      where: { mahasiswaId: mId },
      orderBy: [{ tahunAjaran: "desc" }, { semester: "desc" }],
      include: { items: { include: { mataKuliah: true } } },
    });
    res.json(list);
  }),
);
