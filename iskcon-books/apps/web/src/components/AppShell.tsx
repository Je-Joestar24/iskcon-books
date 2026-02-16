import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CheckCircle,
  Warehouse,
  BarChart3,
  Settings,
  LogOut,
  ShieldCheck,
  Users,
  FileText,
} from "lucide-react";
import { useAuthStore } from "../stores/authStore";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
  mobileVisible?: boolean;
}

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const isCoordinator = user?.role === "COORDINATOR" || isAdmin;

  const navItems: NavItem[] = [
    { to: "/distribute", label: "Distribute", icon: <BookOpen size={20} />, mobileVisible: true },
    { to: "/approvals", label: "Approvals", icon: <CheckCircle size={20} />, roles: ["COORDINATOR", "ADMIN", "SUPER_ADMIN"], mobileVisible: true },
    { to: "/inventory", label: "Inventory", icon: <Warehouse size={20} />, roles: ["COORDINATOR", "ADMIN", "SUPER_ADMIN"], mobileVisible: true },
    { to: "/reports", label: "Reports", icon: <BarChart3 size={20} />, mobileVisible: true },
    { to: "/users", label: "Users", icon: <Users size={20} />, roles: ["ADMIN", "SUPER_ADMIN"] },
    { to: "/audit", label: "Audit Log", icon: <FileText size={20} />, roles: ["ADMIN", "SUPER_ADMIN"] },
    { to: "/settings", label: "Settings", icon: <Settings size={20} />, mobileVisible: true },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.roles || item.roles.includes(user?.role || "")
  );
  const mobileNav = visibleNav.filter((item) => item.mobileVisible);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex h-[100dvh] flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-gray-200 md:bg-white">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b border-gray-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
            B
          </div>
          <span className="text-lg font-bold text-gray-900">ISKCON Books</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {visibleNav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* User / Logout */}
        <div className="border-t border-gray-200 p-3">
          <div className="mb-2 flex items-center gap-3 px-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">{user?.name}</p>
              <p className="truncate text-xs text-gray-500">{user?.role?.replace("_", " ")}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-red-50 hover:text-danger transition-colors"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-gray-200 bg-white md:hidden">
        {mobileNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                isActive ? "text-primary" : "text-gray-400"
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
