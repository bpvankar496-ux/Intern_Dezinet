const T = "wf_token", U = "wf_user";
const ok = () => typeof window !== "undefined";

export const getToken = () => (ok() ? localStorage.getItem(T) : null);
export const getUser = () => (ok() ? localStorage.getItem(U) : null);
export const setSession = (token: string, username: string) => { localStorage.setItem(T, token); localStorage.setItem(U, username); };
export const clearSession = () => { localStorage.removeItem(T); localStorage.removeItem(U); };
