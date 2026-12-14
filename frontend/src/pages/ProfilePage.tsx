import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, UserCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { useAuth } from "../context/AuthContext";
import { ApiError, api } from "../services/api";

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [roleTitle, setRoleTitle] = useState(user?.role_title || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({
        full_name: fullName.trim(),
        role_title: roleTitle.trim(),
        bio: bio.trim(),
      });
      setUser(updated);
      setProfileFeedback({ type: "ok", text: "Profile updated and saved to database." });
    } catch (err) {
      setProfileFeedback({
        type: "err",
        text: err instanceof ApiError ? err.message : "Failed to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    setSavingPassword(true);
    try {
      const res = await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordFeedback({ type: "ok", text: res.message });
    } catch (err) {
      setPasswordFeedback({
        type: "err",
        text: err instanceof ApiError ? err.message : "Failed to update password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppShell title="User Profile" subtitle="Manage your developer identity and account security">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Card */}
        <section className="glass-card rounded-2xl p-6">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{user?.full_name}</h2>
              <p className="text-xs text-slate-400">
                @{user?.username} • {user?.email}
              </p>
            </div>
          </div>

          {profileFeedback && (
            <div
              role="status"
              className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs ${
                profileFeedback.type === "ok"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-200"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-300">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="prof-role" className="block text-xs font-semibold text-slate-300">
                Engineering Role / Title
              </label>
              <input
                id="prof-role"
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-300">
                Bio
              </label>
              <textarea
                id="prof-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell teammates about the languages and architectures you work on..."
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070b17] p-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Save Profile
            </button>
          </form>
        </section>

        {/* Security / Password Card */}
        <section className="glass-card rounded-2xl p-6">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-sky-400">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Account Security</h2>
              <p className="text-xs text-slate-400">
                Passwords are hashed with Argon2id on the backend
              </p>
            </div>
          </div>

          {passwordFeedback && (
            <div
              role="status"
              className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs ${
                passwordFeedback.type === "ok"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-200"
              }`}
            >
              <span>{passwordFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <div>
              <label htmlFor="pw-current" className="block text-xs font-semibold text-slate-300">
                Current Password
              </label>
              <input
                id="pw-current"
                type={showPasswords ? "text" : "password"}
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="pw-new" className="block text-xs font-semibold text-slate-300">
                New Password
              </label>
              <input
                id="pw-new"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              />
              <p className="mt-1 text-xs text-slate-400">
                At least 8 characters with 1 letter and 1 number.
              </p>
            </div>

            <button
              type="button"
              aria-pressed={showPasswords}
              onClick={() => setShowPasswords((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              {showPasswords ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {showPasswords ? "Hide passwords" : "Show passwords"}
            </button>

            <div>
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
              >
                {savingPassword && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Update Password
              </button>
            </div>
          </form>

          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
            Account created:{" "}
            <span className="text-slate-200">
              {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
            </span>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
