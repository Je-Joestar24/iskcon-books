import { useNavigate, Link } from "react-router-dom";
import { LogOut, Users, BookOpen, FileText, History, DollarSign, ChevronRight } from "lucide-react";
import { useAuthStore } from "../stores/authStore";

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: "bg-red-100 text-danger",
  ADMIN: "bg-blue-100 text-blue-700",
  COORDINATOR: "bg-amber-100 text-amber-700",
  VOLUNTEER: "bg-green-100 text-green-700",
};

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const handleLogout = () => {
    if (!confirm("Are you sure you want to sign out?")) return;
    logout();
    navigate("/login");
  };

  return (
    <div className="mx-auto max-w-lg p-4">
      <h1 className="mb-4 text-xl font-bold text-gray-900 md:text-2xl">Settings</h1>

      {/* Profile card */}
      <div className="mb-4 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-gray-200">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
          {user?.name?.charAt(0).toUpperCase()}
        </div>
        <p className="text-lg font-semibold text-gray-900">{user?.name}</p>
        <p className="text-sm text-gray-500">@{user?.identifier}</p>
        <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${ROLE_COLORS[user?.role || ""]}`}>
          {user?.role?.replace("_", " ")}
        </span>
      </div>

      {/* Menu */}
      <div className="mb-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
        {isAdmin && (
          <>
            <MenuLink to="/users" icon={<Users size={18} />} label="Manage Users" />
            <MenuLink to="/audit" icon={<FileText size={18} />} label="Audit Log" />
          </>
        )}
        <MenuLink to="/my-distributions" icon={<History size={18} />} label="My Distributions" />
        <MenuLink to="/reports" icon={<DollarSign size={18} />} label="My Ledger" last />
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-danger transition hover:bg-red-50"
      >
        <LogOut size={18} /> Sign Out
      </button>
    </div>
  );
}

function MenuLink({ to, icon, label, last }: { to: string; icon: React.ReactNode; label: string; last?: boolean }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-4 py-3.5 text-sm text-gray-700 transition hover:bg-gray-50 ${
        last ? "" : "border-b border-gray-100"
      }`}
    >
      <span className="text-gray-400">{icon}</span>
      <span className="flex-1 font-medium">{label}</span>
      <ChevronRight size={16} className="text-gray-300" />
    </Link>
  );
}
