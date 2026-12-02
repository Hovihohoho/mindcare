import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { refreshSessionStorage, tokenStorage, userStorage } from "@/shared/lib/storage";
import { authApi } from "../api/auth.api";

export function useCurrentUser() {
  return useQuery({
    queryKey: ["current-user"],
    queryFn: async () => {
      if (!tokenStorage.get()) {
        if (!refreshSessionStorage.has()) return null;
        try {
          const session = await authApi.refresh();
          tokenStorage.set(session.accessToken);
          userStorage.set(session.user);
        } catch (error) {
          const status = isAxiosError(error) ? error.response?.status : undefined;
          // Auth currently reports an invalid refresh cookie as HTTP 400.
          if (status !== 400 && status !== 401 && status !== 403) throw error;
          tokenStorage.clear();
          return null;
        }
      }
      return authApi.me();
    },
    retry: false,
  });
}
