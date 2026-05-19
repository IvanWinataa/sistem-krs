import type { Role } from "@prisma/client";

export type AuthUser = {
  id: string;
  role: Role;
  mahasiswaId?: string;
  dosenId?: string;
};
