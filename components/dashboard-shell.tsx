"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  ChevronsUpDown,
  House,
  LayoutGrid,
  LogOut,
  Mail,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  UserRound,
  Zap,
} from "lucide-react";

import { ModeToggle } from "@/components/mode-toggle";

const client = createAuthClient();
const navigation = [
  { label: "Overview", href: "/dashboard", icon: House },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { label: "Profile", href: "/dashboard/profile", icon: UserRound },
  { label: "Layout", href: "/dashboard/layout-editor", icon: LayoutGrid },
  { label: "Themes", href: "/dashboard/themes", icon: Palette },
  { label: "Messages", href: "/dashboard/messages", icon: Mail },
  { label: "Settings", href: "/dashboard/settings", icon: Settings2 },
];

const SIDEBAR_EVENT = "sidebar-collapsed-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot() {
  try {
    return window.localStorage.getItem("sidebar-collapsed") === "true";
  } catch {
    return false;
  }
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const collapsed = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, () => false);

  function toggleCollapsed() {
    const next = !collapsed;
    try {
      window.localStorage.setItem("sidebar-collapsed", String(next));
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  const current =
    navigation.find((item) => item.href === pathname) || navigation[0];

  async function signOut() {
    await client.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div
      className={`dashboard${collapsed ? " is-collapsed" : ""}`}
      style={
        collapsed
          ? { gridTemplateColumns: "0px minmax(0, 1fr)" }
          : undefined
      }
    >
      <aside
        className="sidebar"
        aria-hidden={collapsed}
        style={
          collapsed
            ? { width: 0, padding: 0, borderRight: 0, overflow: "hidden", pointerEvents: "none" }
            : undefined
        }
      >
        <Link
          href="/dashboard"
          className="dashboard-brand"
          aria-label="Profile Studio home"
          title="Arzur Sanctum"
          style={collapsed ? { padding: 0, justifyContent: "center" } : undefined}
        >
          <span className="dashboard-brand-mark">
            <Zap size={19} fill="currentColor" strokeWidth={2.5} />
          </span>
          {!collapsed && (
            <span className="dashboard-brand-copy">
              <strong>Arzur Sanctum</strong>
              <small>PROFILE STUDIO</small>
            </span>
          )}
        </Link>

        <div
          className="workspace-picker"
          aria-label="Current workspace"
          title="My workspace"
          style={collapsed ? { padding: 8, width: 48, justifyContent: "center" } : undefined}
        >
          <div className="workspace-avatar">
            <UserRound size={17} />
          </div>
          {!collapsed && (
            <>
              <div>
                <strong>My workspace</strong>
                <span>Personal profile</span>
              </div>
              <ChevronsUpDown size={15} className="workspace-chevron" />
            </>
          )}
        </div>

        {!collapsed && <div className="sidebar-label">WORKSPACE</div>}
        <nav
          className="dashboard-nav"
          aria-label="Dashboard navigation"
          style={collapsed ? { width: "100%", alignItems: "center" } : undefined}
        >
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                className={`dashboard-nav-link${pathname === item.href ? " active" : ""}`}
                href={item.href}
                key={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={pathname === item.href ? "page" : undefined}
                style={
                  collapsed
                    ? { width: 46, height: 44, padding: 0, justifyContent: "center" }
                    : undefined
                }
              >
                <Icon size={18} strokeWidth={1.8} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && pathname === item.href && <span className="nav-active-dot" />}
              </Link>
            );
          })}
        </nav>

        <div
          className="sidebar-bottom"
          style={collapsed ? { width: "100%", alignItems: "center" } : undefined}
        >
          <div
            className="sidebar-status"
            title="Profile controls"
            style={collapsed ? { justifyContent: "center", padding: "8px 0", gap: 6 } : undefined}
          >
            <Activity size={15} />
            {!collapsed && <span>Profile controls</span>}
            <span className="status-led" />
          </div>
          <Link
            href="/"
            className="sidebar-utility"
            title="View public profile"
            aria-label="View public profile"
            style={collapsed ? { width: 44, height: 38, padding: 0, justifyContent: "center" } : undefined}
          >
            {!collapsed && <span>View public profile</span>} <ArrowUpRight size={16} />
          </Link>
          <button
            className="sidebar-utility"
            type="button"
            onClick={signOut}
            title="Sign out"
            aria-label="Sign out"
            style={collapsed ? { width: 44, height: 38, padding: 0, justifyContent: "center" } : undefined}
          >
            {!collapsed && <span>Sign out</span>} <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="dashboard-frame">
        <div className="dashboard-topbar">
          <div className="dashboard-breadcrumb">
            <button
              type="button"
              className="sidebar-toggle-btn"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <span>Workspace</span>
            <span className="crumb-divider">/</span>
            <strong>{current.label}</strong>
          </div>
          <div className="topbar-right">
            <span className="topbar-live">
              <i /> STUDIO ONLINE
            </span>
            <ModeToggle />
            <span className="topbar-avatar">
              <UserRound size={17} />
            </span>
          </div>
        </div>
        <main className="dashmain" id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
