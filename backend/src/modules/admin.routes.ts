import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";
import { cacheDel, cacheGet, cacheSet, CACHE_KEYS } from "../cache/redis.js";
import { HttpError } from "../middleware/error-handler.js";
import { requireParamId } from "../utils/route-params.js";

export const adminRouter = Router();

adminRouter.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    const cached = await cacheGet<{ counts: Record<string, number> }>(CACHE_KEYS.DASHBOARD);
    if (cached) {
      return res.json(cached);
    }
    const [mahasiswa, dosen, mataKuliah, krsMenunggu] = await Promise.all([
      prisma.mahasiswa.count(),
      prisma.dosen.count(),
      prisma.mataKuliah.count({ where: { aktif: true } }),
      prisma.krs.count({ where: { status: "DIAJUKAN" } }),
    ]);
    const counts = {
      mahasiswa,
      dosen,
      mataKuliahAktif: mataKuliah,
      krsMenungguPersetujuan: krsMenunggu,
    };
    const payload = { counts };
    await cacheSet(CACHE_KEYS.DASHBOARD, payload, 60);
    res.json(payload);
  }),
);

const mahasiswaCreate = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  nim: z.string().min(1),
  nama: z.string().min(1),
  programStudi: z.string().min(1),
  semester: z.coerce.number().int().min(1).max(20),
  dosenPembimbingId: z.string().nullable().optional(),
});

const mahasiswaUpdate = z.object({
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  nim: z.string().min(1).optional(),
  nama: z.string().min(1).optional(),
  programStudi: z.string().min(1).optional(),
  semester: z.coerce.number().int().min(1).max(20).optional(),
  dosenPembimbingId: z.string().nullable().optional(),
});

adminRouter.get(
  "/mahasiswa",
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const list = await prisma.mahasiswa.findMany({
      where: q
        ? {
            OR: [
              { nim: { contains: q, mode: "insensitive" } },
              { nama: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        user: { select: { email: true } },
        dosenPembimbing: { select: { id: true, nidn: true, nama: true } },
      },
      orderBy: { nim: "asc" },
    });
    res.json(list);
  }),
);

adminRouter.post(
  "/mahasiswa",
  asyncHandler(async (req, res) => {
    const body = mahasiswaCreate.parse(req.body);
    if (body.dosenPembimbingId) {
      const d = await prisma.dosen.findUnique({ where: { id: body.dosenPembimbingId } });
      if (!d) throw HttpError(400, "Dosen pembimbing tidak ditemukan");
    }
    const passwordHash = await bcrypt.hash(body.password, 10);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: body.email,
          passwordHash,
          role: "MAHASISWA",
        },
      });
      return tx.mahasiswa.create({
        data: {
          userId: user.id,
          nim: body.nim,
          nama: body.nama,
          programStudi: body.programStudi,
          semester: body.semester,
          dosenPembimbingId: body.dosenPembimbingId ?? null,
        },
        include: {
          user: { select: { email: true } },
          dosenPembimbing: { select: { id: true, nidn: true, nama: true } },
        },
      });
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.status(201).json(created);
  }),
);

adminRouter.get(
  "/mahasiswa/:id",
  asyncHandler(async (req, res) => {
    const m = await prisma.mahasiswa.findUnique({
      where: { id: requireParamId(req) },
      include: {
        user: { select: { email: true } },
        dosenPembimbing: { select: { id: true, nidn: true, nama: true } },
      },
    });
    if (!m) throw HttpError(404, "Mahasiswa tidak ditemukan");
    res.json(m);
  }),
);

adminRouter.patch(
  "/mahasiswa/:id",
  asyncHandler(async (req, res) => {
    const body = mahasiswaUpdate.parse(req.body);
    const existing = await prisma.mahasiswa.findUnique({
      where: { id: requireParamId(req) },
      include: { user: true },
    });
    if (!existing) throw HttpError(404, "Mahasiswa tidak ditemukan");
    if (body.dosenPembimbingId) {
      const d = await prisma.dosen.findUnique({ where: { id: body.dosenPembimbingId } });
      if (!d) throw HttpError(400, "Dosen pembimbing tidak ditemukan");
    }
    const passwordHash = body.password ? await bcrypt.hash(body.password, 10) : undefined;
    const updated = await prisma.$transaction(async (tx) => {
      if (body.email || passwordHash) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(body.email ? { email: body.email } : {}),
            ...(passwordHash ? { passwordHash } : {}),
          },
        });
      }
      return tx.mahasiswa.update({
        where: { id: existing.id },
        data: {
          ...(body.nim !== undefined ? { nim: body.nim } : {}),
          ...(body.nama !== undefined ? { nama: body.nama } : {}),
          ...(body.programStudi !== undefined ? { programStudi: body.programStudi } : {}),
          ...(body.semester !== undefined ? { semester: body.semester } : {}),
          ...(body.dosenPembimbingId !== undefined ? { dosenPembimbingId: body.dosenPembimbingId } : {}),
        },
        include: {
          user: { select: { email: true } },
          dosenPembimbing: { select: { id: true, nidn: true, nama: true } },
        },
      });
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.json(updated);
  }),
);

adminRouter.delete(
  "/mahasiswa/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.mahasiswa.findUnique({ where: { id: requireParamId(req) } });
    if (!existing) throw HttpError(404, "Mahasiswa tidak ditemukan");
    await prisma.user.delete({ where: { id: existing.userId } });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.status(204).send();
  }),
);

const dosenCreate = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  nidn: z.string().min(1),
  nama: z.string().min(1),
  programStudi: z.string().min(1),
});

const dosenUpdate = z.object({
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  nidn: z.string().min(1).optional(),
  nama: z.string().min(1).optional(),
  programStudi: z.string().min(1).optional(),
});

adminRouter.get(
  "/dosen",
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const list = await prisma.dosen.findMany({
      where: q
        ? {
            OR: [
              { nidn: { contains: q, mode: "insensitive" } },
              { nama: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        user: { select: { email: true } },
        _count: { select: { mahasiswas: true } },
      },
      orderBy: { nama: "asc" },
    });
    res.json(
      list.map((d) => ({
        ...d,
        jumlahMahasiswaBimbingan: d._count.mahasiswas,
        _count: undefined,
      })),
    );
  }),
);

adminRouter.post(
  "/dosen",
  asyncHandler(async (req, res) => {
    const body = dosenCreate.parse(req.body);
    const passwordHash = await bcrypt.hash(body.password, 10);
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: body.email,
          passwordHash,
          role: "DOSEN",
        },
      });
      return tx.dosen.create({
        data: {
          userId: user.id,
          nidn: body.nidn,
          nama: body.nama,
          programStudi: body.programStudi,
        },
        include: { user: { select: { email: true } }, _count: { select: { mahasiswas: true } } },
      });
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.status(201).json({
      ...created,
      jumlahMahasiswaBimbingan: created._count.mahasiswas,
      _count: undefined,
    });
  }),
);

adminRouter.get(
  "/dosen/:id",
  asyncHandler(async (req, res) => {
    const d = await prisma.dosen.findUnique({
      where: { id: requireParamId(req) },
      include: { user: { select: { email: true } }, _count: { select: { mahasiswas: true } } },
    });
    if (!d) throw HttpError(404, "Dosen tidak ditemukan");
    res.json({
      ...d,
      jumlahMahasiswaBimbingan: d._count.mahasiswas,
      _count: undefined,
    });
  }),
);

adminRouter.patch(
  "/dosen/:id",
  asyncHandler(async (req, res) => {
    const body = dosenUpdate.parse(req.body);
    const existing = await prisma.dosen.findUnique({
      where: { id: requireParamId(req) },
      include: { user: true },
    });
    if (!existing) throw HttpError(404, "Dosen tidak ditemukan");
    const passwordHash = body.password ? await bcrypt.hash(body.password, 10) : undefined;
    const updated = await prisma.$transaction(async (tx) => {
      if (body.email || passwordHash) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(body.email ? { email: body.email } : {}),
            ...(passwordHash ? { passwordHash } : {}),
          },
        });
      }
      return tx.dosen.update({
        where: { id: existing.id },
        data: {
          ...(body.nidn !== undefined ? { nidn: body.nidn } : {}),
          ...(body.nama !== undefined ? { nama: body.nama } : {}),
          ...(body.programStudi !== undefined ? { programStudi: body.programStudi } : {}),
        },
        include: { user: { select: { email: true } }, _count: { select: { mahasiswas: true } } },
      });
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.json({
      ...updated,
      jumlahMahasiswaBimbingan: updated._count.mahasiswas,
      _count: undefined,
    });
  }),
);

adminRouter.delete(
  "/dosen/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.dosen.findUnique({ where: { id: requireParamId(req) } });
    if (!existing) throw HttpError(404, "Dosen tidak ditemukan");
    const supervising = await prisma.mahasiswa.count({ where: { dosenPembimbingId: existing.id } });
    if (supervising > 0) {
      throw HttpError(
        400,
        `Tidak dapat menghapus dosen yang masih memiliki ${supervising} mahasiswa bimbingan. Ubah pemetaan DPA terlebih dahulu.`,
      );
    }
    await prisma.user.delete({ where: { id: existing.userId } });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.status(204).send();
  }),
);

const mkCreate = z.object({
  kode: z.string().min(1),
  nama: z.string().min(1),
  sks: z.coerce.number().int().min(1).max(24),
  aktif: z.boolean().optional(),
});

const mkUpdate = mkCreate.partial();

adminRouter.get(
  "/mata-kuliah",
  asyncHandler(async (_req, res) => {
    const list = await prisma.mataKuliah.findMany({ orderBy: { kode: "asc" } });
    res.json(list);
  }),
);

adminRouter.post(
  "/mata-kuliah",
  asyncHandler(async (req, res) => {
    const body = mkCreate.parse(req.body);
    const created = await prisma.mataKuliah.create({
      data: {
        kode: body.kode,
        nama: body.nama,
        sks: body.sks,
        aktif: body.aktif ?? true,
      },
    });
    await cacheDel(CACHE_KEYS.MK_LIST, CACHE_KEYS.DASHBOARD);
    res.status(201).json(created);
  }),
);

adminRouter.patch(
  "/mata-kuliah/:id",
  asyncHandler(async (req, res) => {
    const body = mkUpdate.parse(req.body);
    const updated = await prisma.mataKuliah.update({
      where: { id: requireParamId(req) },
      data: body,
    });
    await cacheDel(CACHE_KEYS.MK_LIST, CACHE_KEYS.DASHBOARD);
    res.json(updated);
  }),
);

adminRouter.delete(
  "/mata-kuliah/:id",
  asyncHandler(async (req, res) => {
    await prisma.mataKuliah.delete({ where: { id: requireParamId(req) } });
    await cacheDel(CACHE_KEYS.MK_LIST, CACHE_KEYS.DASHBOARD);
    res.status(204).send();
  }),
);

const dpaBulk = z.object({
  updates: z.array(
    z.object({
      mahasiswaId: z.string(),
      dosenPembimbingId: z.string().nullable(),
    }),
  ),
});

adminRouter.patch(
  "/dpa/mahasiswa/:id",
  asyncHandler(async (req, res) => {
    const body = z.object({ dosenPembimbingId: z.string().nullable() }).parse(req.body);
    if (body.dosenPembimbingId) {
      const d = await prisma.dosen.findUnique({ where: { id: body.dosenPembimbingId } });
      if (!d) throw HttpError(400, "Dosen tidak ditemukan");
    }
    const updated = await prisma.mahasiswa.update({
      where: { id: requireParamId(req) },
      data: { dosenPembimbingId: body.dosenPembimbingId },
      include: {
        user: { select: { email: true } },
        dosenPembimbing: { select: { id: true, nidn: true, nama: true } },
      },
    });
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.json(updated);
  }),
);

adminRouter.post(
  "/dpa/bulk",
  asyncHandler(async (req, res) => {
    const body = dpaBulk.parse(req.body);
    for (const u of body.updates) {
      if (u.dosenPembimbingId) {
        const d = await prisma.dosen.findUnique({ where: { id: u.dosenPembimbingId } });
        if (!d) throw HttpError(400, `Dosen tidak ditemukan untuk mahasiswa ${u.mahasiswaId}`);
      }
    }
    await prisma.$transaction(
      body.updates.map((u) =>
        prisma.mahasiswa.update({
          where: { id: u.mahasiswaId },
          data: { dosenPembimbingId: u.dosenPembimbingId },
        }),
      ),
    );
    await cacheDel(CACHE_KEYS.DASHBOARD);
    res.json({ ok: true, count: body.updates.length });
  }),
);
