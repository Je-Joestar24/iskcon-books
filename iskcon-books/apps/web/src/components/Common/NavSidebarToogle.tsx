import { PanelLeftClose, PanelLeft } from "lucide-react";

interface NavSidebarToogleProps {
  open: boolean;
  onToggle: () => void;
  className?: string;
}

export function NavSidebarToogle({
  open,
  onToggle,
  className = "",
}: NavSidebarToogleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 ${className}`}
      aria-label={open ? "Close sidebar" : "Open sidebar"}
      aria-expanded={open}
    >
      {open ? (
        <PanelLeftClose size={20} aria-hidden />
      ) : (
        <PanelLeft size={20} aria-hidden />
      )}
    </button>
  );
}
