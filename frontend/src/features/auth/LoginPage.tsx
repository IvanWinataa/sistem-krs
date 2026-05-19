import { FormEvent, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/context/AuthContext";
import { api } from "@/lib/api-client";
import { Button, Card, Field, Input } from "@/components/ui";

export function LoginPage() {
  const { auth, login } = useAuth();
  const loc = useLocation() as { state?: { from?: string } };
  const from = loc.state?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ token: string; user: AuthUser }>(`/auth/login`, { email, password });
      return res.data;
    },
    onSuccess: (data) => {
      login(data.token, data.user);
    },
    onError: (e) => {
      if (axios.isAxiosError(e)) setErr(String(e.response?.data?.error?.message ?? "Gagal masuk."));
      else setErr("Terjadi kesalahan pada jaringan.");
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    mutation.mutate();
  }

  if (auth.status === "authed") {
    if (auth.user.role === "ADMIN") return <Navigate to="/admin" replace />;
    if (auth.user.role === "MAHASISWA") return <Navigate to="/mahasiswa/krs" replace />;
    return <Navigate to="/dosen/krs" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold text-slate-50">Masuk ke Sistem KRS</h1>
          <p className="mt-2 text-sm text-slate-500">Gunakan akun yang diberikan admin kampus Anda.</p>
        </div>
        <Card>
          <form className="space-y-4" onSubmit={onSubmit}>
            <Field label="Email">
              <Input value={email} onChange={(ev) => setEmail(ev.target.value)} type="email" autoComplete="username" />
            </Field>
            <Field label="Kata sandi">
              <Input value={password} onChange={(ev) => setPassword(ev.target.value)} type="password" autoComplete="current-password" />
            </Field>
            {from !== "/" ? <p className="text-xs text-amber-300/90">Masuk untuk mengakses {from}.</p> : null}
            {err ? <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{err}</p> : null}
            <Button type="submit" className="w-full" variant="primary" disabled={mutation.isPending}>
              {mutation.isPending ? "Memproses…" : "Masuk"}
            </Button>
          </form>
        </Card>
        <p className="mt-6 text-center text-xs text-slate-600">
          Demo seed: admin@kampus.test / password123 · mahasiswa1@kampus.test / password123
        </p>
      </div>
    </div>
  );
}
