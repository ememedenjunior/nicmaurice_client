import { useEffect, useState } from "react";
import Cookies from "js-cookie";
import api, { errorMessage } from "../utils/api";

// Shared "Change password" button + dialog for students, lecturers and admins.
// `endpoint` is the role's change-password route. The server signs the old
// session out when the password changes, so it sends back a fresh token.
export default function ChangePasswordButton({ endpoint, className = "", label = "Change password", openOnMount = false }) {
  const [open, setOpen] = useState(openOnMount);
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setForm({ currentPassword: "", newPassword: "", confirm: "" });
    setError("");
    setDone(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.newPassword.length < 8) return setError("New password must be at least 8 characters.");
    if (form.newPassword !== form.confirm) return setError("The new passwords do not match.");
    setBusy(true);
    try {
      const { data } = await api.post(endpoint, {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      if (data.token) Cookies.set("token", data.token, { expires: 1, sameSite: "strict", secure: window.location.protocol === "https:" });
      try {
        const d = JSON.parse(Cookies.get("data") || "null");
        if (d && d.mustChangePassword) {
          Cookies.set("data", JSON.stringify({ ...d, mustChangePassword: false }), { expires: 1, sameSite: "strict", secure: window.location.protocol === "https:" });
        }
      } catch {
        /* cookie not readable: nothing to update */
      }
      setDone(true);
      setTimeout(close, 1800);
    } catch (err) {
      setError(errorMessage(err, "Could not change the password."));
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 outline-none focus:ring-2 focus:ring-blue-500";
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className || "px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600"}>
        {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4" onClick={close}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-6 space-y-3" aria-label="Change password">
            <h2 className="text-xl font-bold text-gray-900">Change password</h2>
            {done ? (
              <p className="p-3 rounded-lg bg-green-50 text-green-700 text-sm">Password updated.</p>
            ) : (
              <>
                {error && <p role="alert" className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</p>}
                <input type="password" autoComplete="current-password" required placeholder="Current password" className={field} value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
                <input type="password" autoComplete="new-password" required minLength={8} maxLength={128} placeholder="New password (8+ characters)" className={field} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
                <input type="password" autoComplete="new-password" required placeholder="Confirm new password" className={field} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
                <div className="flex gap-2 justify-end pt-1">
                  <button type="button" onClick={close} className="px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-700">Cancel</button>
                  <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-50">{busy ? "Saving…" : "Update password"}</button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
