import { createContext, useContext } from "react";
import type { AdminPermission, AdminSession } from "./admin-api";

export const AdminSessionContext = createContext<AdminSession | null>(null);

export function useCan(permission: AdminPermission): boolean {
  const session = useContext(AdminSessionContext);
  return session?.permissions.includes(permission) ?? false;
}
