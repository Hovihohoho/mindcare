const USER_KEY = "mindcare.user";
const REFRESH_SESSION_KEY = "mindcare.refresh-session";
let accessToken: string | null = null;

export const tokenStorage = {
  get: () => accessToken,
  set: (token: string) => {
    accessToken = token;
    localStorage.setItem(REFRESH_SESSION_KEY, "1");
    window.dispatchEvent(new Event("mindcare:auth-changed"));
  },
  clear: () => {
    accessToken = null;
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(REFRESH_SESSION_KEY);
    window.dispatchEvent(new Event("mindcare:auth-changed"));
  },
};

export const refreshSessionStorage = {
  has: () => localStorage.getItem(REFRESH_SESSION_KEY) === "1",
};

export const userStorage = {
  get: <T>() => {
    const value = sessionStorage.getItem(USER_KEY);
    if (!value) return null;

    try {
      return JSON.parse(value) as T;
    } catch {
      sessionStorage.removeItem(USER_KEY);
      return null;
    }
  },
  set: <T>(user: T) => sessionStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => sessionStorage.removeItem(USER_KEY),
};
