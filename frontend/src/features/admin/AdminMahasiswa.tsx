import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Button, Card, Field, Input, Select } from "@/components/ui";

type DosenMini = { id: string; nidn: string; nama: string };
type MahasiswaRow = {
  id: string;
  nim: string;
  nama: string;
  programStudi: string;
  semester: number;
  user: { email: string };
  dosenPembimbing?: DosenMini | null;
};

export function AdminMahasiswaPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
    nim: "",
    nama: "",
    programStudi: "",
    semester: "1",
    dosenPembimbingId: "",
  });

  const dosenQuery = useQuery({
    queryKey: ["admin", "dosen", "lite"],
    queryFn: async () => {
      const res = await api.get<DosenMini[]>("/admin/dosen");
      return res.data;
    },
  });

  const query = useQuery({
    queryKey: ["admin", "mahasiswa", q],
    queryFn: async () => {
      const res = await api.get<MahasiswaRow[]>("/admin/mahasiswa", { params: q ? { q } : {} });
      return res.data;
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      await api.post("/admin/mahasiswa", {
        ...form,
        semester: Number(form.semester),
        dosenPembimbingId: form.dosenPembimbingId || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "mahasiswa"] });
      qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      setCreating(false);
      setForm({
        email: "",
        password: "",
        nim: "",
        nama: "",
        programStudi: "",
        semester: "1",
        dosenPembimbingId: "",
      });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/mahasiswa/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "mahasiswa"] });
      qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const rows = query.data ?? [];
  const dosenOpts = useMemo(() => dosenQuery.data ?? [], [dosenQuery.data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">Mahasiswa</h1>
          <p className="text-sm text-slate-500">CRUD lengkap termasuk tautan akun pengguna dan DPA.</p>
        </div>
        <Button type="button" variant="ghost" onClick={() => setCreating((v) => !v)}>
          {creating ? "Tutup formulir" : "Tambah mahasiswa"}
        </Button>
      </div>

      {creating ? (
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-slate-100">Mahasiswa baru</h2>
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
            <Field label="NIM">
              <Input value={form.nim} onChange={(e) => setForm((s) => ({ ...s, nim: e.target.value }))} />
            </Field>
            <Field label="Nama">
              <Input value={form.nama} onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))} />
            </Field>
            <Field label="Program studi">
              <Input value={form.programStudi} onChange={(e) => setForm((s) => ({ ...s, programStudi: e.target.value }))} />
            </Field>
            <Field label="Semester (angka)">
              <Input value={form.semester} onChange={(e) => setForm((s) => ({ ...s, semester: e.target.value }))} />
            </Field>
            <Field label="Dosen pembimbing (opsional)">
              <Select
                value={form.dosenPembimbingId}
                onChange={(e) => setForm((s) => ({ ...s, dosenPembimbingId: e.target.value }))}
              >
                <option value="">— belum ada —</option>
                {dosenOpts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nama} ({d.nidn})
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => createMut.reset()}>
              Batal mutate state
            </Button>
            <Button type="button" variant="primary" disabled={createMut.isPending} onClick={() => createMut.mutate()}>
              Simpan
            </Button>
          </div>
          {createMut.isError ? <p className="mt-3 text-xs text-rose-300">Gagal menyimpan. Periksa isian.</p> : null}
        </Card>
      ) : null}

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Input placeholder="Cari nim / nama…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="pb-2 pr-3 font-medium">NIM</th>
                <th className="pb-2 pr-3 font-medium">Nama</th>
                <th className="pb-2 pr-3 font-medium">Email</th>
                <th className="pb-2 pr-3 font-medium">Prodi</th>
                <th className="pb-2 pr-3 font-medium">Sms</th>
                <th className="pb-2 pr-3 font-medium">DPA</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {query.isLoading ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Memuat…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Tidak ada data.
                  </td>
                </tr>
              ) : (
                rows.map((m) => (
                  <tr key={m.id} className="border-b border-slate-900/70">
                    <td className="py-3 pr-3 font-mono text-[11px] text-sky-300">{m.nim}</td>
                    <td className="py-3 pr-3 text-sm text-slate-100">{m.nama}</td>
                    <td className="py-3 pr-3 text-[11px] text-slate-400">{m.user.email}</td>
                    <td className="py-3 pr-3">{m.programStudi}</td>
                    <td className="py-3 pr-3">{m.semester}</td>
                    <td className="py-3 pr-3 text-[11px] text-slate-400">
                      {m.dosenPembimbing ? `${m.dosenPembimbing.nama}` : "—"}
                    </td>
                    <td className="py-3">
                      <Button
                        variant="danger"
                        type="button"
                        disabled={deleteMut.isPending}
                        onClick={() => {
                          if (confirm(`Hapus ${m.nim}? Akun pengguna juga dihapus.`)) deleteMut.mutate(m.id);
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
