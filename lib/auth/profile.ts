import type { Admin } from "@/types/domain";

export type AdminProfile = {
  id: string;
  email: string;
  fullName: string;
  role: Admin["role"];
};

export function toAdminProfile(admin: Admin): AdminProfile {
  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.full_name,
    role: admin.role,
  };
}
