import type { ReactNode } from "react";
import { LogOut, Shield } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import brandSymbol from "@assets/Brand_symbol_tile.png";
import { navigationGroups } from "./navigation";
import { useAuth } from "@context/AuthProvider";
import { usePost } from "@hooks/usePost";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@components/ui/tooltip";
import { toast } from "sonner";
import "./dashboard.css";

function formatRole(role: string | null) {
  if (!role) return "No role";

  return role
    .split(/[-_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

type WorkspaceLayoutProps = {
  section: string;
  page: string;
  title: string;
  description: string;
  children: ReactNode;
};

export default function WorkspaceLayout({
  section,
  page,
  title,
  description,
  children,
}: WorkspaceLayoutProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const logoutRequest = usePost<void, { message: string }>("/api/v1/logout");
  const userName = user?.name ?? "Workspace user";
  const userRole = user?.role ?? null;
  const isAdmin = userRole?.toLowerCase() === "admin";

  const handleLogout = async () => {
    try {
      await logoutRequest.mutateAsync(undefined);
      toast.success("You have been signed out.");
    } catch (error) {
      toast.error("Could not invalidate the server token.", {
        description: error instanceof Error ? error.message : "Logout request failed.",
      });
    } finally {
      logout();
      navigate("/", { replace: true });
    }
  };

  return (
    <div className="workspace-dashboard">
      <aside className="workspace-sidebar">
        <Link className="workspace-brand" to="/dashboard" aria-label="Asterion Nexus">
          <span className="workspace-brand-mark">
            <img src={brandSymbol} alt="" />
          </span>
          <span>Asterion Nexus</span>
        </Link>

        <nav className="workspace-navigation" aria-label="Workspace navigation">
          {navigationGroups.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.adminOnly || isAdmin,
            );
            if (visibleItems.length === 0) return null;

            return (
              <div className="workspace-nav-group" key={group.label}>
                <p className="workspace-nav-label">{group.label}</p>
                {visibleItems.map((item) => {
                  const isActive = item.href === pathname;
                  const Icon = item.iconComponent;
                  return (
                    <Link
                      key={item.label}
                      to={item.href}
                      className={`workspace-nav-item${isActive ? " is-active" : ""}`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {item.icon && (
                        <img className="workspace-nav-icon" src={item.icon} alt="" />
                      )}
                      {Icon && <Icon size={16} strokeWidth={1.8} aria-hidden="true" />}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="workspace-sidebar-footer">
          <p>Field atlas / Nexus</p>
          <strong>Asterion global</strong>
          <span>Engineering operations</span>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-breadcrumb" aria-label="Breadcrumb">
            <Link to="/dashboard">Dashboard</Link>
            <span className="breadcrumb-chevron" aria-hidden="true">›</span>
            <strong aria-current="page">{title}</strong>
          </div>
          <div className="workspace-user">
            <div className="workspace-user-identity">
              <span className="workspace-user-icon" aria-hidden="true">
                <Shield size={17} strokeWidth={1.7} />
              </span>
              <span>
                <strong>{userName}</strong>
                <small>{formatRole(userRole)}</small>
              </span>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      className="workspace-signout-button"
                      type="button"
                      onClick={handleLogout}
                      disabled={logoutRequest.isPending}
                      aria-label={`Sign out ${userName}`}
                    >
                      <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  }
                />
                <TooltipContent
                  side="bottom"
                  align="end"
                  className="workspace-user-tooltip"
                >
                  <span className="workspace-user-tooltip-icon" aria-hidden="true">
                    <LogOut size={15} strokeWidth={2} />
                  </span>
                  <span className="workspace-user-tooltip-copy">
                    <strong>Sign out</strong>
                    <small>Click to end your session</small>
                  </span>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </header>

        <main className="workspace-content">
          <div className="workspace-page-heading">
            <p className="workspace-eyebrow">
              {section} <span>/</span> {page}
            </p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
          <footer className="workspace-content-footer">
            <span>NQ-204</span>
            <span>/</span>
            <span>All times UTC</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
