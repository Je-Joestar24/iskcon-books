import { NavLink } from "react-router-dom";
import { NavSidebarToogle } from "./NavSidebarToogle";
import { NavProfile } from "./NavProfile";

interface NavHeaderProps {
  sidebarOpen: boolean;
  onSidebarToggle: () => void;
}

export function NavHeader({ sidebarOpen, onSidebarToggle }: NavHeaderProps) {
  return (
    <header
      className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200/80 bg-white px-4 md:px-6"
      role="banner"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <NavSidebarToogle
          open={sidebarOpen}
          onToggle={onSidebarToggle}
          className="md:hidden"
        />
        <NavLink
          to="/"
          className="flex items-center gap-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:ring-offset-2"
          aria-label="ISKCON Books home"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
            B
          </div>
          <span className="hidden font-semibold text-gray-900 sm:inline md:text-lg">
            ISKCON Books
          </span>
        </NavLink>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <NavProfile />
      </div>
    </header>
  );
}
