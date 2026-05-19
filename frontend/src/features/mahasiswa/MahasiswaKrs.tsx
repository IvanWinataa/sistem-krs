import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Button, Card, Field, Input, Select } from "@/components/ui";

type Mk = { id: string; kode: string; nama: string; sks: number };
type Krs = {
  id: string;
  tahunAjaran: string;
  semester: "GANJIL" | "GENAP";
  status: "DRAFT" | "DIAJUKAN" | "DISETUJUI" | "DITOLAK";
  catatanDosen?: string | null;
  items: { mataKuliah: Mk }[];
};

function RiwayatTable() {
  const query = useQuery({
    queryKey: ["mahasiswa", "krs", "all"],
    queryFn: async () => {
      const res = await api.get<Krs[]>("/mahasiswa/krs");
      return res.data;
    },
  });
  const rows = query.data ?? [];
  return query.isLoading ? (
    <p className="text-xs text-slate-500">Memuat riwayat…</p>
  ) : (
    <table className="w-full text-left text-xs">
      <thead className="text-[10px] uppercase tracking-wide text-slate-500">
        <tr>
          <th className="pb-2 pr-2">TA</th>
          <th className="pb-2 pr-2">Smtr</th>
          <th className="pb-2 pr-2">Status</th>
          <th className="pb-2">MK</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-t border-slate-900 text-slate-300">
            <td className="py-3 pr-2 font-mono text-[11px] text-sky-300">{r.tahunAjaran}</td>
            <td className="py-3 pr-2">{r.semester}</td>
            <td className="py-3 pr-2">{r.status}</td>
            <td className="py-3">{r.items.length}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MahasiswaKrsPage() {
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
  const defaultTa = `${currentYear}/${currentYear + 1}`;
  const [tahunAjaran, setTahunAjaran] = useState(defaultTa);
  const [semester, setSemester] = useState<"GANJIL" | "GENAP">("GANJIL");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const mkQuery = useQuery({
    queryKey: ["mahasiswa", "mk"],
    queryFn: async () => {
      const res = await api.get<Mk[]>("/mata-kuliah");
      return res.data;
    },
  });

  const krsQuery = useQuery({
    queryKey: ["mahasiswa", "krs", "current", tahunAjaran, semester],
    queryFn: async () => {
      const res = await api.get<Krs>("/mahasiswa/krs/current", {
        params: { tahunAjaran, semester },
      });
      return res.data;
    },
  });

  useEffect(() => {
    const k = krsQuery.data;
    if (!k) return;
    setSelected(new Set(k.items.map((i) => i.mataKuliah.id)));
    // Sinkron seleksi ketika pergantian periode/id KRS baru dari server
  }, [krsQuery.data?.id, tahunAjaran, semester]);

  const saveMut = useMutation({
    mutationFn: async (ids: string[]) => {
      const id = krsQuery.data?.id;
      if (!id) throw new Error("KRS tidak siap");
      await api.put(`/mahasiswa/krs/${id}/items`, { mataKuliahIds: ids });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mahasiswa", "krs"] });
      await qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const submitMut = useMutation({
    mutationFn: async () => {
      const id = krsQuery.data?.id;
      if (!id) throw new Error("KRS tidak ada");
      await api.post(`/mahasiswa/krs/${id}/ajukan`);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mahasiswa", "krs"] });
      await qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const mks = mkQuery.data ?? [];
  const krs = krsQuery.data;
  const sksSum = useMemo(() => {
    const map = new Map(mks.map((m) => [m.id, m.sks] as const));
    let sum = 0;
    selected.forEach((id) => {
      sum += map.get(id) ?? 0;
    });
    return sum;
  }, [mks, selected]);

  function toggleMk(id: string) {
    if (krs?.status && krs.status !== "DRAFT") return;
    setSelected((prev) => {
      const ns = new Set(prev);
      if (ns.has(id)) ns.delete(id);
      else ns.add(id);
      return ns;
    });
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold text-slate-50">Isi Kartu Rencana Studi</h1>
        <p className="text-sm text-slate-500">
          Anda hanya boleh mengedit saat status <span className="font-mono text-slate-400">DRAFT</span>. Ajukan kepada DPA setelah yakin dengan pilihan.
        </p>
      </header>

      <Card>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Tahun ajaran (contoh 2025/2026)">
            <Input value={tahunAjaran} onChange={(e) => setTahunAjaran(e.target.value)} />
          </Field>
          <Field label="Semester">
            <Select value={semester} onChange={(e) => setSemester(e.target.value as "GANJIL" | "GENAP")}>
              <option value="GANJIL">Ganjil</option>
              <option value="GENAP">Genap</option>
            </Select>
          </Field>
          <div className="flex items-end">
            <Button
              variant="ghost"
              type="button"
              disabled={krsQuery.isFetching}
              onClick={() => krsQuery.refetch()}
              className="w-full md:w-auto"
            >
              Muat ulang periode ini
            </Button>
          </div>
        </div>
      </Card>

      {krs ? (
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="rounded-full bg-slate-800 px-3 py-1 font-mono text-[11px] text-sky-300">
              STATUS: {krs.status}
            </span>
            <span>Jumlah MK dipilih: {selected.size}</span>
            <span>Total SKS: {sksSum}</span>
          </div>
          {krs.status !== "DRAFT" && krs.catatanDosen ? (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
              <span className="font-semibold">Catatan DPA: </span>
              {krs.catatanDosen}
            </div>
          ) : null}
          <div className="divide-y divide-slate-900">
            {krsQuery.isLoading || mkQuery.isLoading ? (
              <p className="py-10 text-center text-sm text-slate-500">Memuat data MK…</p>
            ) : (
              mks.map((m) => {
                const checked = selected.has(m.id);
                const disabled = krs.status !== "DRAFT";
                return (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-start gap-3 py-4 ${disabled ? "opacity-60" : "hover:bg-slate-900/60"}`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-sky-500"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleMk(m.id)}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-100">
                        {m.kode} · {m.nama}
                      </p>
                      <p className="text-xs text-slate-500">{m.sks} SKS</p>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={krs.status !== "DRAFT" || saveMut.isPending}
              onClick={() => saveMut.mutate([...selected])}
            >
              Simpan sebagai draft
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={krs.status !== "DRAFT" || submitMut.isPending || selected.size === 0}
              onClick={() => submitMut.mutate()}
            >
              Ajukan kepada DPA
            </Button>
          </div>
          {saveMut.isError || submitMut.isError ? (
            <p className="mt-3 text-xs text-rose-300">Ada kesalahan. Pastikan Anda punya DPA dan data valid.</p>
          ) : null}
        </Card>
      ) : (
        <p className="text-sm text-slate-500">Menyiapkan KRS untuk periode terpilih…</p>
      )}

      <Card>
        <h2 className="mb-2 text-sm font-semibold text-slate-50">Riwayat KRS</h2>
        <RiwayatTable />
      </Card>
    </div>
  );
}
