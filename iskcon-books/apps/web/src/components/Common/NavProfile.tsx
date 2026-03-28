import { useState, useRef, useEffect } from "react";
import { LogOut, User, ChevronDown, X, KeyRound } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { useNavigate } from "react-router-dom";

export function NavProfile() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const changePassword = useAuthStore((s) => s.changePassword);
  const clearError = useAuthStore((s) => s.clearError);
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [editIdentifier, setEditIdentifier] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editName, setEditName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (drawerOpen && user) {
      setEditIdentifier(user.identifier ?? "");
      setEditEmail(user.email ?? "");
      setEditName(user.name ?? "");
      setProfileError(null);
      setPasswordError(null);
      if (!showPasswordForm) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    }
  }, [drawerOpen, user]);

  const handleLogout = () => {
    setDropdownOpen(false);
    setDrawerOpen(false);
    logout();
    navigate("/login");
  };

  const openProfileDrawer = () => {
    setDropdownOpen(false);
    setDrawerOpen(true);
  };

  const handleSaveProfile = async () => {
    const emailTrim = editEmail.trim().toLowerCase();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setProfileError("Please enter a valid email address.");
      return;
    }
    setProfileSaving(true);
    setProfileError(null);
    clearError();
    try {
      await updateProfile({
        name: editName.trim(),
        identifier: editIdentifier.trim(),
        email: emailTrim,
      });
    } catch (e: any) {
      setProfileError(e?.message ?? "Update failed");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }
    setPasswordSaving(true);
    setPasswordError(null);
    clearError();
    try {
      await changePassword(currentPassword, newPassword);
      setShowPasswordForm(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (e: any) {
      setPasswordError(e?.message ?? "Password change failed");
    } finally {
      setPasswordSaving(false);
    }
  };

  const initial = user?.name?.charAt(0).toUpperCase() ?? "?";

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen((o) => !o)}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary/30"
          aria-expanded={dropdownOpen}
          aria-haspopup="true"
          aria-label="Account menu"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initial}
          </div>
          <div className="hidden min-w-0 text-left sm:block">
            <p className="truncate text-sm font-medium text-gray-900">
              {user?.name ?? "User"}
            </p>
            <p className="truncate text-xs text-gray-500">
              {user?.role?.replace("_", " ") ?? ""}
            </p>
          </div>
          <ChevronDown
            size={16}
            className={`shrink-0 text-gray-400 transition ${dropdownOpen ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        {dropdownOpen && (
          <div
            className="absolute right-0 top-full z-50 mt-1 w-56 rounded-xl border border-gray-200/80 bg-white py-1 shadow-lg"
            role="menu"
          >
            <button
              type="button"
              onClick={openProfileDrawer}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:bg-gray-50"
              role="menuitem"
            >
              <User size={18} className="shrink-0 text-gray-500" aria-hidden />
              Profile
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 transition hover:bg-red-50 hover:text-red-700 focus:outline-none focus:bg-red-50"
              role="menuitem"
            >
              <LogOut size={18} className="shrink-0" aria-hidden />
              Sign out
            </button>
          </div>
        )}
      </div>

      {/* Right drawer: Profile */}
      {drawerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/20 transition-opacity md:bg-transparent"
            aria-hidden
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l border-gray-200/80 bg-white shadow-xl transition-transform md:max-w-xl"
            role="dialog"
            aria-label="Profile"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200/80 px-4 py-3">
              <h2 className="text-sm font-semibold text-gray-900">Profile</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30"
                aria-label="Close"
              >
                <X size={20} aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {/* First row: display section */}
              <div className="flex items-center gap-4 rounded-xl border border-gray-200/80 bg-gray-50/50 p-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-gray-900">
                    {user?.name ?? "User"}
                  </p>
                  <p className="truncate text-sm text-gray-500">
                    {user?.identifier ?? "—"}
                  </p>
                  {user?.email && (
                    <p className="truncate text-xs text-gray-400">{user.email}</p>
                  )}
                  <span className="mt-1.5 inline-flex rounded-full bg-gray-200/80 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    {user?.role?.replace("_", " ") ?? "—"}
                  </span>
                </div>
              </div>

              {/* Editable: identifier & name */}
              <section className="mt-6" aria-labelledby="edit-profile-heading">
                <h3 id="edit-profile-heading" className="text-sm font-medium text-gray-700">
                  Edit profile
                </h3>
                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="profile-identifier" className="block text-xs font-medium text-gray-500">
                      Identifier
                    </label>
                    <input
                      id="profile-identifier"
                      type="text"
                      value={editIdentifier}
                      onChange={(e) => setEditIdentifier(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="e.g. john.doe"
                      autoComplete="username"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-email" className="block text-xs font-medium text-gray-500">
                      Email
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-name" className="block text-xs font-medium text-gray-500">
                      Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="Full name"
                      autoComplete="name"
                    />
                  </div>
                  {profileError && (
                    <p className="text-sm text-red-600" role="alert">
                      {profileError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={profileSaving}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-60"
                  >
                    {profileSaving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </section>

              {/* Change password */}
              <section className="mt-8 border-t border-gray-200/80 pt-6" aria-labelledby="password-heading">
                <h3 id="password-heading" className="text-sm font-medium text-gray-700">
                  Password
                </h3>
                {!showPasswordForm ? (
                  <button
                    type="button"
                    onClick={() => setShowPasswordForm(true)}
                    className="mt-3 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <KeyRound size={18} aria-hidden />
                    Change password
                  </button>
                ) : (
                  <div className="mt-3 space-y-3">
                    <div>
                      <label htmlFor="current-password" className="block text-xs font-medium text-gray-500">
                        Current password
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="••••••••"
                        autoComplete="current-password"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-password" className="block text-xs font-medium text-gray-500">
                        New password
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="••••••••"
                        autoComplete="new-password"
                      />
                    </div>
                    <div>
                      <label htmlFor="confirm-password" className="block text-xs font-medium text-gray-500">
                        Confirm new password
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="••••••••"
                        autoComplete="new-password"
                      />
                    </div>
                    {passwordError && (
                      <p className="text-sm text-red-600" role="alert">
                        {passwordError}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleChangePassword}
                        disabled={passwordSaving}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-60"
                      >
                        {passwordSaving ? "Updating…" : "Update password"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordForm(false);
                          setCurrentPassword("");
                          setNewPassword("");
                          setConfirmPassword("");
                          setPasswordError(null);
                        }}
                        className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <div className="mt-8 border-t border-gray-200/80 pt-6">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <LogOut size={18} aria-hidden />
                  Sign out
                </button>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
