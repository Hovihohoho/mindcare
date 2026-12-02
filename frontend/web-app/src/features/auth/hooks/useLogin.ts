import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { tokenStorage, userStorage } from "@/shared/lib/storage";
import { authApi } from "../api/auth.api";
import { loginDestination } from "../lib/loginDestination";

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

      navigate(loginDestination(session.user.role, returnTo), { replace: true });
    },
  });
}
