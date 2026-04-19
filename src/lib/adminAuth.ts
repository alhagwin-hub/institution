// Client-side admin gate. Note: this is NOT secure server-side.
// Anyone with browser dev tools can bypass it. Use a real auth system for production.
const ADMIN_PASSWORD = "119237@";
const STORAGE_KEY = "bbf_admin_authed";

export const checkAdminPassword = (password: string): boolean => {
  if (password === ADMIN_PASSWORD) {
    sessionStorage.setItem(STORAGE_KEY, "1");
    return true;
  }
  return false;
};

export const isAdminAuthed = (): boolean =>
  sessionStorage.getItem(STORAGE_KEY) === "1";

export const adminLogout = () => sessionStorage.removeItem(STORAGE_KEY);
