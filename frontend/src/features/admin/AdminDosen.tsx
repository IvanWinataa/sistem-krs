import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Button, Card, Field, Input } from "@/components/ui";

type DosenRow = {
  id: string;
  nidn: string;
  nama: string;
  programStudi: string;
  user: { email: string };
  jumlahMahasiswaBimbingan?: number;
};

export function AdminDosenPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
    nidn: "",
    nama: "",
    programStudi: "",
  });

  const query = useQuery({
    queryKey: ["admin", "dosen", q],
    queryFn: async () => {
      const res = await api.get<DosenRow[]>("/admin/dosen", { params: q ? { q } : {} });
      return res.data;
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      await api.post("/admin/dosen", form);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "dosen"] });
      qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      setOpen(false);
      setForm({ email: "", password: "", nidn: "", nama: "", programStudi: "" });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/dosen/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "dosen"] });
      qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const rows = query.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Dosen</h1>
          <p className="text-sm text-slate-500">Informasi mencakup perkiraan jumlah mahasiswa bimbingan via agregasi.</p>
        </div>
        <Button type="button" variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? "Tutup formulir" : "Tambah dosen"}
        </Button>
      </div>

      {open ? (
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-slate-100">Dosen baru</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Email">
              <Input value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} />
            </Field>
            <Field label="Kata sandi awal">
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
              />
            </Field>
            <Field label="NIDN">
              <Input value={form.nidn} onChange={(e) => setForm((s) => ({ ...s, nidn: e.target.value }))} />
            </Field>
            <Field label="Nama">
              <Input value={form.nama} onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))} />
            </Field>
            <Field label="Program studi">
              <Input value={form.programStudi} onChange={(e) => setForm((s) => ({ ...s, programStudi: e.target.value }))} />
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="button" variant="primary" disabled={createMut.isPending} onClick={() => createMut.mutate()}>
              Simpan
            </Button>
          </div>
          {createMut.isError ? <p className="mt-3 text-xs text-rose-300">Gagal menyimpan.</p> : null}
        </Card>
      ) : null}

      <Card>
        <Input placeholder="Cari NIDN / nama…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-xs" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="pb-2 pr-3 font-medium">NIDN</th>
                <th className="pb-2 pr-3 font-medium">Nama</th>
                <th className="pb-2 pr-3 font-medium">Email</th>
                <th className="pb-2 pr-3 font-medium">Prodi</th>
                <th className="pb-2 pr-3 font-medium">Jml Bimbing</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {query.isLoading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Memuat…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Tidak ada data.
                  </td>
                </tr>
              ) : (
                rows.map((d) => (
                  <tr key={d.id} className="border-b border-slate-900/70">
                    <td className="py-3 pr-3 font-mono text-[11px] text-sky-300">{d.nidn}</td>
                    <td className="py-3 pr-3 text-sm text-slate-100">{d.nama}</td>
                    <td className="py-3 pr-3 text-[11px] text-slate-400">{d.user.email}</td>
                    <td className="py-3 pr-3">{d.programStudi}</td>
                    <td className="py-3 pr-3">{d.jumlahMahasiswaBimbingan ?? 0}</td>
                    <td className="py-3">
                      <Button
                        variant="danger"
                        type="button"
                        disabled={deleteMut.isPending}
                        onClick={() => {
                          if (confirm(`Hapus ${d.nama}?`)) deleteMut.mutate(d.id);
                        }}
                      >
                        Hapus
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
