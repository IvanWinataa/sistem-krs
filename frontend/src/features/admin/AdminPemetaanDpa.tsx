import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { api } from "@/lib/api-client";
import { Button, Card, Select } from "@/components/ui";

type DosenRow = {
  id: string;
  nidn: string;
  nama: string;
  user?: { email: string };
};
type MahasiswaRow = {
  id: string;
  nim: string;
  nama: string;
  semester: number;
  programStudi: string;
  dosenPembimbing?: { id: string; nidn: string; nama: string } | null;
};

export function AdminPemetaanDpaPage() {
  const qc = useQueryClient();
  const [local, setLocal] = useState<Record<string, string>>({});

  const dosenQ = useQuery({
    queryKey: ["admin", "dosen", "all"],
    queryFn: async () => {
      const res = await api.get<DosenRow[]>("/admin/dosen");
      return res.data;
    },
  });

  const mhsQ = useQuery({
    queryKey: ["admin", "mahasiswa", "all-dpa"],
    queryFn: async () => {
      const res = await api.get<MahasiswaRow[]>("/admin/mahasiswa");
      return res.data;
    },
  });

  const rows = mhsQ.data ?? [];

  const mut = useMutation({
    mutationFn: async ({ map, list }: { map: Record<string, string>; list: MahasiswaRow[] }) => {
      await api.post("/admin/dpa/bulk", {
        updates: list.map((m) => ({
          mahasiswaId: m.id,
          dosenPembimbingId:
            map[m.id] !== undefined ? (map[m.id] === "" ? null : map[m.id]) : m.dosenPembimbing?.id ?? null,
        })),
      });
    },
    onSuccess: async () => {
      setLocal({});
      await qc.invalidateQueries({ queryKey: ["admin", "mahasiswa"] });
      await qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const dosenOpts = useMemo(() => dosenQ.data ?? [], [dosenQ.data]);

  function valueFor(m: MahasiswaRow): string {
    if (local[m.id] !== undefined) return local[m.id];
    return m.dosenPembimbing?.id ?? "";
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold text-slate-50">Pemetaan DPA</h1>
        <p className="text-sm text-slate-500">Setiap pembaruan menimpa kombinasi DPA secara massal dalam satu kiriman.</p>
      </header>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Ubah salah satu atau semua kombinasi, lalu kirim ({rows.length} mahasiswa).
          </p>
          <Button
            variant="primary"
            type="button"
            disabled={mut.isPending || mhsQ.isLoading || rows.length === 0}
            onClick={() => mut.mutate({ map: local, list: rows })}
          >
            {mut.isPending ? "Menyimpan…" : "Simpan pemetaan"}
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="pb-2 pr-3 font-medium">NIM</th>
                <th className="pb-2 pr-3 font-medium">Nama</th>
                <th className="pb-2 pr-3 font-medium">Semester</th>
                <th className="pb-2 font-medium">Dosen pembimbing</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-b border-slate-900/70">
                  <td className="py-3 pr-3 font-mono text-[11px] text-sky-300">{m.nim}</td>
                  <td className="py-3 pr-3 text-sm text-slate-100">{m.nama}</td>
                  <td className="py-3 pr-3">{m.semester}</td>
                  <td className="py-3">
                    <Select
                      value={valueFor(m)}
                      onChange={(e) =>
                        setLocal((s) => ({
                          ...s,
                          [m.id]: e.target.value,
                        }))
                      }
                    >
                      <option value="">Belum ada</option>
                      {dosenOpts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nama}
                        </option>
                      ))}
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {mut.isError ? <p className="mt-4 text-xs text-rose-300">Gagal menyimpan pemetaan.</p> : null}
      </Card>
    </div>
  );
}
