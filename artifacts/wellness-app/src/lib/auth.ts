export const getToken = () => localStorage.getItem("wellness_token");
export const setToken = (token: string) => localStorage.setItem("wellness_token", token);
export const removeToken = () => localStorage.removeItem("wellness_token");

export const getUser = () => {
  const user = localStorage.getItem("wellness_user");
  return user ? JSON.parse(user) : null;
};
export const setUser = (user: any) => localStorage.setItem("wellness_user", JSON.stringify(user));
export const removeUser = () => localStorage.removeItem("wellness_user");
