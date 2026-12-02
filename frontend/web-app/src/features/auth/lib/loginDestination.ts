import type { UserRole } from "../types/auth.types";

export function loginDestination(role: UserRole, returnTo?: string) {
  if (role === "ROLE_ADMIN") return "/admin";
  return returnTo?.startsWith("/") && !returnTo.startsWith("//")
    ? returnTo
    : "/";
}
