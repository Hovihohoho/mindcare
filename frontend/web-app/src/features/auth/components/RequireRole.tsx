import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import type { AuthUser, UserRole } from "../types/auth.types";
import { Loading } from "@/shared";
import { useCurrentUser } from "../hooks/useCurrentUser";

export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const location = useLocation();
  const currentUser = useCurrentUser();
  if (currentUser.isLoading) return <div className="grid min-h-screen place-items-center"><Loading /></div>;
  const user = currentUser.data as AuthUser | undefined;
  if (!user) {
    return <Navigate replace state={{ from: location.pathname }} to="/login" />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate replace to="/forbidden" />;
  }
  return children;
}
