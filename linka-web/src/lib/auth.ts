export type LinkaUser = {
  id: string;
  full_name?: string;
  role?: string;
  phone?: string;
};

export function getStoredUser(): LinkaUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("linka_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LinkaUser;
  } catch {
    return null;
  }
}

export function setStoredUser(user: LinkaUser | null) {
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem("linka_user", JSON.stringify(user));
  else localStorage.removeItem("linka_user");
}
