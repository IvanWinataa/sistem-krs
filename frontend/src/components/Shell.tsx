import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { Role } from "@/context/AuthContext";
import { Button } from "@/components/ui";

const nav: { to: string; label: string; roles: Role[] }[] = [
  { to: "/admin", label: "Dashboard", roles: ["ADMIN"] },
  { to: "/admin/mahasiswa", label: "Mahasiswa", roles: ["ADMIN"] },
  { to: "/admin/dosen", label: "Dosen", roles: ["ADMIN"] },
  { to: "/admin/mata-kuliah", label: "Mata Kuliah", roles: ["ADMIN"] },
  { to: "/admin/dpa", label: "Pemetaan DPA", roles: ["ADMIN"] },
  { to: "/mahasiswa/krs", label: "Isi KRS", roles: ["MAHASISWA"] },
  { to: "/dosen/krs", label: "KRS Bimbingan", roles: ["DOSEN"] },
];

export function Shell() {
  const { auth, logout } = useAuth();
  if (auth.status !== "authed") return <Outlet />;

  const items = nav.filter((n) => n.roles.includes(auth.user.role));

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sm font-bold text-sky-300">
              KRS
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-100">Sistem Kartu Rencana Studi</p>
              <p className="text-xs text-slate-500">
                {auth.user.email} · {auth.user.role}
              </p>
            </div>
          </div>
          <Button variant="ghost" onClick={logout}>
            Keluar
          </Button>
        </div>
      </header>
      <nav className="border-b border-slate-900/80 bg-slate-950/60 md:hidden">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              className={({ isActive }) =>
                `shrink-0 rounded-xl px-3 py-1 text-xs whitespace-nowrap ${
                  isActive ? "bg-sky-600/20 font-medium text-sky-200 ring-1 ring-sky-500/30" : "text-slate-400"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="space-y-1">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/admin"}
                className={({ isActive }) =>
                  `block rounded-xl px-3 py-2 text-sm transition ${
                    isActive
                      ? "bg-sky-600/15 font-medium text-sky-200 ring-1 ring-sky-500/30"
                      : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
