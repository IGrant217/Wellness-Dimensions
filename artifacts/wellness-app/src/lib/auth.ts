interface StoredUser {
  id: number;
  name: string;
  email: string;
  school: string;
  avatarUrl: string | null;
  points: number;
  createdAt: string | Date;
}

export const getToken = () => localStorage.getItem("wellness_token");
export const setToken = (token: string) => localStorage.setItem("wellness_token", token);
export const removeToken = () => localStorage.removeItem("wellness_token");

export const getUser = (): StoredUser | null => {
  const user = localStorage.getItem("wellness_user");
  return user ? (JSON.parse(user) as StoredUser) : null;
};
export const setUser = (user: StoredUser) => localStorage.setItem("wellness_user", JSON.stringify(user));
export const removeUser = () => localStorage.removeItem("wellness_user");
