import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "@/components/Shell";
import type { Role } from "@/context/AuthContext";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui";
import { LoginPage } from "@/features/auth/LoginPage";
import { AdminDashboard } from "@/features/admin/AdminDashboard";
import { AdminMahasiswaPage } from "@/features/admin/AdminMahasiswa";
import { AdminDosenPage } from "@/features/admin/AdminDosen";
import { AdminMatakuliahPage } from "@/features/admin/AdminMatakuliah";
import { AdminPemetaanDpaPage } from "@/features/admin/AdminPemetaanDpa";
import { MahasiswaKrsPage } from "@/features/mahasiswa/MahasiswaKrs";
import { DosenKrsPage } from "@/features/dosen/DosenKrs";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { auth } = useAuth();
  const location = useLocation();
  if (auth.status !== "authed") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { auth } = useAuth();
  if (auth.status !== "authed") return null;
  if (!roles.includes(auth.user.role)) {
    return (
      <Card className="border border-rose-500/40">
        <h1 className="text-lg font-semibold text-rose-200">403 · Akses ditolak</h1>
        <p className="mt-2 text-sm text-rose-100/70">Akun Anda tidak memiliki hak melihat halaman ini.</p>
      </Card>
    );
  }
  return children;
}

function RoleHome() {
  const { auth } = useAuth();
  if (auth.status !== "authed") return null;
  if (auth.user.role === "ADMIN") return <Navigate to="/admin" replace />;
  if (auth.user.role === "MAHASISWA") return <Navigate to="/mahasiswa/krs" replace />;
  return <Navigate to="/dosen/krs" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<RoleHome />} />
        <Route
          path="/admin"
          element={
            <RequireRole roles={["ADMIN"]}>
              <AdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/admin/mahasiswa"
          element={
            <RequireRole roles={["ADMIN"]}>
              <AdminMahasiswaPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/dosen"
          element={
            <RequireRole roles={["ADMIN"]}>
              <AdminDosenPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/mata-kuliah"
          element={
            <RequireRole roles={["ADMIN"]}>
              <AdminMatakuliahPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/dpa"
          element={
            <RequireRole roles={["ADMIN"]}>
              <AdminPemetaanDpaPage />
            </RequireRole>
          }
        />
        <Route
          path="/mahasiswa/krs"
          element={
            <RequireRole roles={["MAHASISWA"]}>
              <MahasiswaKrsPage />
            </RequireRole>
          }
        />
        <Route
          path="/dosen/krs"
          element={
            <RequireRole roles={["DOSEN"]}>
              <DosenKrsPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
