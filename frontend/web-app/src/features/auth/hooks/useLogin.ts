import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { tokenStorage, userStorage } from "@/shared/lib/storage";
import { authApi } from "../api/auth.api";

export function useLogin(returnTo?: string) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: async (session) => {
      await queryClient.cancelQueries({ queryKey: ["current-user"], exact: true });
      tokenStorage.set(session.accessToken);
      userStorage.set(session.user);
      queryClient.setQueryData(["current-user"], session.user);

      const roleDestination =
        session.user.role === "ROLE_ADMIN"
          ? "/admin"
          : "/";
      const destination = returnTo?.startsWith("/") && !returnTo.startsWith("//")
        ? returnTo
        : roleDestination;
      navigate(destination, { replace: true });
    },
  });
}
