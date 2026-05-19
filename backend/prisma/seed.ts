import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const pw = await bcrypt.hash("password123", 10);

  await prisma.user.upsert({
    where: { email: "admin@kampus.test" },
    update: { passwordHash: pw },
    create: {
      email: "admin@kampus.test",
      passwordHash: pw,
      role: "ADMIN",
    },
  });

  const dosenUsers = await Promise.all([
    prisma.user.upsert({
      where: { email: "dosen1@kampus.test" },
      update: {},
      create: {
        email: "dosen1@kampus.test",
        passwordHash: pw,
        role: "DOSEN",
      },
    }),
    prisma.user.upsert({
      where: { email: "dosen2@kampus.test" },
      update: {},
      create: {
        email: "dosen2@kampus.test",
        passwordHash: pw,
        role: "DOSEN",
      },
    }),
  ]);

  const dosen1 = await prisma.dosen.upsert({
    where: { userId: dosenUsers[0].id },
    update: {},
    create: {
      userId: dosenUsers[0].id,
      nidn: "0011223344",
      nama: "Dr. Kartika Wijaya",
      programStudi: "Teknik Informatika",
    },
  });

  await prisma.dosen.upsert({
    where: { userId: dosenUsers[1].id },
    update: {},
    create: {
      userId: dosenUsers[1].id,
      nidn: "5566778899",
      nama: "Dr. Ahmad Pratama",
      programStudi: "Teknik Informatika",
    },
  });

  const mhsUsers = await Promise.all([
    prisma.user.upsert({
      where: { email: "mahasiswa1@kampus.test" },
      update: {},
      create: {
        email: "mahasiswa1@kampus.test",
        passwordHash: pw,
        role: "MAHASISWA",
      },
    }),
    prisma.user.upsert({
      where: { email: "mahasiswa2@kampus.test" },
      update: {},
      create: {
        email: "mahasiswa2@kampus.test",
        passwordHash: pw,
        role: "MAHASISWA",
      },
    }),
  ]);

  await prisma.mahasiswa.upsert({
    where: { userId: mhsUsers[0].id },
    update: { dosenPembimbingId: dosen1.id },
    create: {
      userId: mhsUsers[0].id,
      nim: "2021001234",
      nama: "Bayu Saputra",
      programStudi: "Teknik Informatika",
      semester: 5,
      dosenPembimbingId: dosen1.id,
    },
  });

  await prisma.mahasiswa.upsert({
    where: { userId: mhsUsers[1].id },
    update: {},
    create: {
      userId: mhsUsers[1].id,
      nim: "2021005678",
      nama: "Lintang Maharani",
      programStudi: "Teknik Informatika",
      semester: 3,
      dosenPembimbingId: dosen1.id,
    },
  });

  const mks = [
    { kode: "TI101", nama: "Pengantar Pemrograman", sks: 3 },
    { kode: "TI102", nama: "Struktur Data", sks: 4 },
    { kode: "TI201", nama: "Basis Data", sks: 3 },
    { kode: "TI202", nama: "Desain Web", sks: 3 },
    { kode: "TI301", nama: "Sistem Informasi", sks: 3 },
  ];

  for (const mk of mks) {
    await prisma.mataKuliah.upsert({
      where: { kode: mk.kode },
      update: {},
      create: { kode: mk.kode, nama: mk.nama, sks: mk.sks, aktif: true },
    });
  }

  console.log("Seed selesai. Akun uji:");
  console.log("- admin@kampus.test / password123");
  console.log("- dosen1@kampus.test / password123");
  console.log("- mahasiswa1@kampus.test / password123");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
