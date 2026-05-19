import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Button, Card, Field, Select, Input } from "@/components/ui";

type KrsDetail = {
  id: string;
  tahunAjaran: string;
  semester: string;
  status: string;
  catatanDosen?: string | null;
  mahasiswa: { nim: string; nama: string; semester: number; programStudi: string };
  items: { mataKuliah: { kode: string; nama: string; sks: number } }[];
};

export function DosenKrsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<string>("DEFAULT");

  const filterParam = status === "DEFAULT" ? undefined : status;

  const q = useQuery({
    queryKey: ["dosen", "krs", filterParam ?? "WAITING"],
    queryFn: async () => {
      const res = await api.get<KrsDetail[]>("/dosen/krs/bimbingan", {
        params: filterParam === "SEMUA" ? { status: "SEMUA" } : filterParam ? { status: filterParam } : {},
      });
      return res.data;
    },
  });

  const prosesMut = useMutation({
    mutationFn: async (payload: { id: string; decision: "SETUJUI" | "TOLAK"; catatan?: string }) => {
      await api.patch(`/dosen/krs/${payload.id}`, {
        decision: payload.decision,
        catatan: payload.catatan,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["dosen", "krs"] });
      await qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const rows = q.data ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-50">KRS mahasiswa bimbingan</h1>
          <p className="text-sm text-slate-500">
            Anda hanya melihat mahasiswa yang memetakan Anda sebagai <span className="text-slate-400">DPA</span>.
          </p>
        </div>
        <Field label="Filter status">
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="min-w-[200px]">
            <option value="DEFAULT">Menunggu (DIAJUKAN)</option>
            <option value="SEMUA">Semua status</option>
            <option value="DIAJUKAN">Hanya diajukan</option>
            <option value="DRAFT">Draft</option>
            <option value="DISETUJUI">Disetujui</option>
            <option value="DITOLAK">Ditolak</option>
          </Select>
        </Field>
      </header>

      {q.isLoading ? <p className="text-sm text-slate-500">Memuat…</p> : null}

      <div className="space-y-4">
        {rows.map((k) => (
          <Card key={k.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  {k.mahasiswa.nama}{" "}
                  <span className="font-mono text-[11px] font-normal text-sky-400">({k.mahasiswa.nim})</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  {k.mahasiswa.programStudi} · semester {k.mahasiswa.semester} · {k.tahunAjaran} ·{" "}
                  <span className="uppercase text-sky-300">{k.semester}</span>
                </p>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-[11px] font-mono uppercase text-sky-200">
                {k.status}
              </span>
            </div>

            <ul className="mt-4 divide-y divide-slate-900 text-xs">
              {k.items.map((it) => (
                <li key={it.mataKuliah.kode} className="flex justify-between py-2 text-slate-300">
                  <span>
                    {it.mataKuliah.kode} · {it.mataKuliah.nama}
                  </span>
                  <span className="text-slate-500">{it.mataKuliah.sks} SKS</span>
                </li>
              ))}
            </ul>

            {k.catatanDosen ? (
              <p className="mt-3 rounded-lg bg-slate-950 px-3 py-2 text-xs text-slate-400">
                <span className="font-semibold text-slate-300">Catatan Anda: </span>
                {k.catatanDosen}
              </p>
            ) : null}

            {k.status === "DIAJUKAN" ? (
              <DecisionForm busy={prosesMut.isPending} onSubmit={(p) => prosesMut.mutate({ id: k.id, ...p })} />
            ) : null}
          </Card>
        ))}

        {rows.length === 0 && !q.isLoading ? <p className="text-sm text-slate-600">Belum ada KRS untuk filter ini.</p> : null}
      </div>
    </div>
  );
}

function DecisionForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (payload: { decision: "SETUJUI" | "TOLAK"; catatan?: string }) => void;
}) {
  const [note, setNote] = useState("");
  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <Field label="Catatan untuk mahasiswa (opsional jika menyetujui)">
        <Input placeholder="Revisi, saran akademik, dsb." value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="ghost" disabled={busy} onClick={() => onSubmit({ decision: "SETUJUI", catatan: note || undefined })}>
          Setujui
        </Button>
        <Button type="button" variant="danger" disabled={busy} onClick={() => onSubmit({ decision: "TOLAK", catatan: note })}>
          Tolak dengan catatan
        </Button>
      </div>
    </div>
  );
}
