import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import {
  BookOpen,
  CheckCircle,
  Warehouse,
  BarChart3,
  Users,
  FileText,
  ListChecks,
} from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { NavHeader } from "./Common/NavHeader";
import { NavSidebarToogle } from "./Common/NavSidebarToogle";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
  mobileVisible?: boolean;
}

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const isCoordinator = user?.role === "COORDINATOR" || isAdmin;

  const navItems: NavItem[] = [
    { to: "/distribute", label: "Distribute", icon: <BookOpen size={20} />, mobileVisible: true },
    { to: "/my-distributions", label: "My Distributions", icon: <ListChecks size={20} />, mobileVisible: true },
    { to: "/approvals", label: "Approvals", icon: <CheckCircle size={20} />, roles: ["COORDINATOR", "ADMIN", "SUPER_ADMIN"], mobileVisible: true },
    { to: "/inventory", label: "Inventory", icon: <Warehouse size={20} />, roles: ["COORDINATOR", "ADMIN", "SUPER_ADMIN"], mobileVisible: true },
    { to: "/reports", label: "Reports", icon: <BarChart3 size={20} />, mobileVisible: true },
    { to: "/users", label: "Users", icon: <Users size={20} />, roles: ["ADMIN", "SUPER_ADMIN"] },
    { to: "/audit", label: "Audit Log", icon: <FileText size={20} />, roles: ["ADMIN", "SUPER_ADMIN"] },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.roles || item.roles.includes(user?.role || "")
  );
  const mobileNav = visibleNav.filter((item) => item.mobileVisible);

  return (
    <div className="flex h-[100dvh] flex-col">
      <NavHeader
        sidebarOpen={sidebarOpen}
        onSidebarToggle={() => setSidebarOpen((o) => !o)}
      />

      <div className="flex min-h-0 flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-gray-200/80 bg-white md:flex">
          <nav className="flex-1 overflow-y-auto p-3">
            <ul className="space-y-0.5">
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
        </aside>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/20 md:hidden"
              aria-hidden
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="fixed left-0 top-14 z-50 flex h-[calc(100dvh-3.5rem)] w-64 flex-col border-r border-gray-200/80 bg-white shadow-lg md:hidden">
              <nav className="flex-1 overflow-y-auto p-3">
                <ul className="space-y-0.5">
                  {visibleNav.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={() => setSidebarOpen(false)}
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
            </aside>
          </>
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1 overflow-y-auto pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-gray-200/80 bg-white md:hidden"
        aria-label="Primary"
      >
        {mobileNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors ${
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
