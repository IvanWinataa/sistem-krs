import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui";
import { api } from "@/lib/api-client";

type DashboardRes = {
  counts: {
    mahasiswa: number;
    dosen: number;
    mataKuliahAktif: number;
    krsMenungguPersetujuan: number;
  };
};

export function AdminDashboard() {
  const q = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: async () => {
      const res = await api.get<DashboardRes>("/admin/dashboard");
      return res.data;
    },
  });

  if (q.isLoading) return <p className="text-sm text-slate-400">Memuat ringkasan…</p>;
  if (q.isError || !q.data) return <p className="text-sm text-rose-300">Gagal memuat dashboard.</p>;

  const c = q.data.counts;
  const stat = [
    { label: "Mahasiswa terdaftar", value: c.mahasiswa },
    { label: "Dosen", value: c.dosen },
    { label: "Mata kuliah aktif", value: c.mataKuliahAktif },
    { label: "KRS menunggu DPA", value: c.krsMenungguPersetujuan },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold text-slate-50">Dashboard admin</h1>
        <p className="text-sm text-slate-500">
          Ringkasan di-cache di Redis TTL 60 detik bila <span className="text-slate-300">REDIS_URL</span> aktif pada
          backend. Mata kuliah (endpoint publik terautentikasi) menggunakan key <span className="font-mono text-slate-400">krs:mk:list</span>{" "}
          dengan header respons <span className="font-mono text-slate-400">X-Cache: HIT|MISS</span>.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {stat.map((s) => (
          <Card key={s.label}>
            <p className="text-xs uppercase tracking-wide text-slate-500">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold text-slate-50">{s.value}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

//