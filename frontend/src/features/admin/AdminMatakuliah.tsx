import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Button, Card, Field, Input } from "@/components/ui";

type Mk = { id: string; kode: string; nama: string; sks: number; aktif: boolean };

export function AdminMatakuliahPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ kode: "", nama: "", sks: "3", aktif: true });

  const query = useQuery({
    queryKey: ["admin", "matakuliah"],
    queryFn: async () => {
      const res = await api.get<Mk[]>("/admin/mata-kuliah");
      return res.data;
    },
  });

  const createMut = useMutation({
    mutationFn: async () => api.post("/admin/mata-kuliah", { ...form, sks: Number(form.sks), aktif: form.aktif }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "matakuliah"] });
      qc.invalidateQueries({ queryKey: ["mahasiswa", "mk"] });
      qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      setOpen(false);
      setForm({ kode: "", nama: "", sks: "3", aktif: true });
    },
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/mata-kuliah/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "matakuliah"] });
      qc.invalidateQueries({ queryKey: ["mahasiswa", "mk"] });
      qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const rows = query.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Mata kuliah</h1>
          <p className="text-sm text-slate-500">Daftar utama dipakai pada pengisian KRS mahasiswa.</p>
        </div>
        <Button variant="ghost" type="button" onClick={() => setOpen((v) => !v)}>
          {open ? "Tutup" : "Tambah MK"}
        </Button>
      </div>

      {open ? (
        <Card>
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Kode">
              <Input value={form.kode} onChange={(e) => setForm((s) => ({ ...s, kode: e.target.value }))} />
            </Field>
            <Field label="Nama">
              <Input value={form.nama} onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))} />
            </Field>
            <Field label="SKS">
              <Input value={form.sks} onChange={(e) => setForm((s) => ({ ...s, sks: e.target.value }))} />
            </Field>
            <Field label="Aktif">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.aktif}
                  onChange={(e) => setForm((s) => ({ ...s, aktif: e.target.checked }))}
                  className="size-4 rounded border-slate-700 bg-slate-950 accent-sky-500"
                />
                ditampilkan ke mahasiswa
              </label>
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="button" variant="primary" disabled={createMut.isPending} onClick={() => createMut.mutate()}>
              Simpan
            </Button>
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="pb-2 pr-3 font-medium">Kode</th>
                <th className="pb-2 pr-3 font-medium">Nama</th>
                <th className="pb-2 pr-3 font-medium">SKS</th>
                <th className="pb-2 pr-3 font-medium">Aktif</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-b border-slate-900/70">
                  <td className="py-3 pr-3 font-mono text-[11px] text-sky-300">{m.kode}</td>
                  <td className="py-3 pr-3 text-sm text-slate-100">{m.nama}</td>
                  <td className="py-3 pr-3">{m.sks}</td>
                  <td className="py-3 pr-3">{m.aktif ? "Ya" : "Tidak"}</td>
                  <td className="py-3">
                    <Button
                      variant="danger"
                      type="button"
                      onClick={() => {
                        if (confirm("Yakin hapus MK?")) delMut.mutate(m.id);
                      }}
                    >
                      Hapus
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
