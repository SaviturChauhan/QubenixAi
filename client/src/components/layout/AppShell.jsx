import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  FileCheck2,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Briefcase,
  UserCircle,
  Search,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getInitials } from "../../utils/formatters";
import CommandPalette from "../modals/CommandPalette";
import toast from "react-hot-toast";

const ADMIN_NAV = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/interns", label: "Interns", icon: Users },
  { to: "/admin/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/admin/submissions", label: "Submissions", icon: FileCheck2 },
];

const INTERN_NAV = [
  { to: "/intern/dashboard", label: "My Tasks", icon: Briefcase },
  { to: "/intern/submissions", label: "My Submissions", icon: FileCheck2 },
  { to: "/intern/profile", label: "Profile & Security", icon: UserCircle },
];

export default function AppShell({ title, subtitle, headerAction, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const navItems = user?.role === "admin" ? ADMIN_NAV : INTERN_NAV;

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out");
    navigate("/login", { replace: true });
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full bg-white border-r border-[#E4E4E7] select-none">
      {/* Brand header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#E4E4E7]">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="h-7 w-7 rounded-md bg-[#18181B] text-white flex items-center justify-center shrink-0">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="2.2" />
              <path d="M14 14L19 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            </svg>
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#09090B] tracking-tight truncate leading-none">
                Qubenix AI
              </div>
              <div className="text-[11px] text-[#71717A] truncate mt-0.5">
                Intern Operations
              </div>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1 rounded-md text-[#71717A] hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1 rounded-md text-[#71717A] hover:text-[#09090B] hover:bg-zinc-100 transition-colors cursor-pointer"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? "bg-zinc-100 text-[#09090B]"
                    : "text-[#52525B] hover:text-[#09090B] hover:bg-zinc-50"
                }`
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#2563EB]" />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#2563EB]" : "text-[#71717A]"
                    }`}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom user card */}
      <div className="p-2.5 border-t border-[#E4E4E7]">
        <div
          className={`flex items-center gap-2.5 p-2 rounded-lg bg-zinc-50 border border-[#E4E4E7] ${
            collapsed && !isMobile ? "justify-center" : ""
          }`}
        >
          <div className="h-7 w-7 rounded-md bg-[#18181B] text-white font-medium text-[11px] flex items-center justify-center shrink-0 font-mono-code">
            {getInitials(user?.name)}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#09090B] truncate">{user?.name}</p>
              <p className="text-[11px] text-[#71717A] truncate capitalize">{user?.role}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={`mt-1.5 w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#52525B] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ${
            collapsed && !isMobile ? "justify-center" : ""
          }`}
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-150 sticky top-0 h-screen z-20 ${
          collapsed ? "w-[68px]" : "w-60"
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-zinc-950/35 backdrop-blur-[2px] flex"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 h-14 bg-white/90 backdrop-blur-md border-b border-[#E4E4E7] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-[#52525B] hover:bg-zinc-100 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-[#09090B] tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11px] text-[#71717A] truncate hidden md:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] bg-zinc-50 hover:bg-zinc-100 text-xs text-[#71717A] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search...</span>
              <kbd className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-white border border-[#E4E4E7] text-[#52525B]">
                ⌘K
              </kbd>
            </button>

            {headerAction}

            <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-[#E4E4E7]">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 text-[#52525B] border border-[#E4E4E7] capitalize">
                {user?.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 rounded-md text-[#71717A] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
