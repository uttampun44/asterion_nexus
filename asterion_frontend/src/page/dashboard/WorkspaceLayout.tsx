import type { ReactNode } from "react";
import { LogOut, Shield } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import brandSymbol from "@assets/Brand_symbol_tile.png";
import { navigationGroups } from "./navigation";
import { useAuth } from "@context/AuthProvider";
import { usePost } from "@hooks/usePost";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@components/ui/tooltip";
import { toast } from "sonner";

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
  const isProjectManager = user?.role === "project-manager";
  const normalizedRole = user?.role?.toLowerCase() ?? "";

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
    <div className="grid min-h-screen min-h-[100svh] grid-cols-[194px_minmax(0,1fr)] bg-[#f5f4e9] text-[#233d3d] max-[1050px]:grid-cols-[180px_minmax(0,1fr)] max-[760px]:block">
      <aside className="sticky top-0 flex h-[100svh] flex-col bg-[#0e3034] px-3 pb-[18px] pt-[19px] text-[#d3ded7] max-[760px]:static max-[760px]:h-auto max-[760px]:px-4 max-[760px]:pb-[10px] max-[760px]:pt-3">
        <Link
          className="flex min-h-10 items-center gap-[9px] whitespace-nowrap border-b border-[rgba(177,205,194,0.18)] px-px pb-[17px] text-[15px] font-bold tracking-[-0.025em] text-[#f4f4e9] no-underline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#f3ac6a] max-[760px]:min-h-[35px] max-[760px]:pb-[10px]"
          to="/dashboard"
          aria-label="Asterion Nexus"
        >
          <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-[7px] bg-[#f4aa68]">
            <img className="size-full object-cover" src={brandSymbol} alt="" />
          </span>
          <span>Asterion Nexus</span>
        </Link>

        <nav
          className="mt-[21px] grid gap-[21px] max-[760px]:mt-[10px] max-[760px]:flex max-[760px]:gap-[18px] max-[760px]:overflow-x-auto"
          aria-label="Workspace navigation"
        >
          {navigationGroups.map((group) => {
            const visibleItems = group.items.filter(
              (item) => item.roles
                ? item.roles.includes(normalizedRole)
                : (!item.adminOnly || isAdmin) && (!item.project_managerOnly || isProjectManager || isAdmin),
            );
            if (visibleItems.length === 0) return null;

            return (
              <div
                className="max-[760px]:flex max-[760px]:shrink-0 max-[760px]:items-center max-[760px]:gap-1"
                key={group.label}
              >
                <p className="mx-2 mb-[7px] font-mono text-[9px] font-medium uppercase tracking-[0.04em] text-[#90aaa3] max-[760px]:hidden">
                  {group.label}
                </p>
                {visibleItems.map((item) => {
                  const isActive = item.href === pathname;
                  const Icon = item.iconComponent;
                  return (
                    <Link
                      key={item.label}
                      to={item.href}
                      className={`relative my-0.5 flex min-h-[33px] items-center gap-[10px] rounded-[5px] px-[9px] text-xs font-medium no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#f3ac6a] max-[760px]:my-0 max-[760px]:min-h-8 max-[760px]:gap-[7px] max-[760px]:px-2 max-[760px]:text-[10px] max-[760px]:whitespace-nowrap ${
                        isActive
                          ? "bg-[#1d4b4d] text-[#f4f4e9]"
                          : "text-[#c3d1ca] hover:bg-[#1d4b4d] hover:text-[#f4f4e9]"
                      }`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {isActive && (
                        <span
                          className="absolute inset-y-0 left-0 w-[3px] rounded-l-[5px] bg-[#f3ac6a]"
                          aria-hidden="true"
                        />
                      )}
                      {item.icon && (
                        <img
                          className="size-4 shrink-0 object-contain max-[760px]:w-[14px]"
                          src={item.icon}
                          alt=""
                        />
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

        <div className="mt-auto grid gap-[5px] rounded-md bg-[#173f42] px-[10px] py-3 text-[10px] max-[760px]:hidden">
          <p className="mb-0.5 mt-0 font-mono text-[8px] uppercase text-[#a9beb5]">
            Field atlas / Nexus
          </p>
          <strong className="font-mono text-[9px] font-semibold uppercase text-[#f3ac6a]">
            Asterion global
          </strong>
          <span className="text-[#d3ded7]">Engineering operations</span>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-[58px] items-center justify-between gap-4 border-b border-[#e3e3d8] bg-[#fffefa] px-6 max-[1050px]:px-[18px] max-[760px]:min-h-[52px] max-[760px]:px-4 max-[520px]:items-start max-[520px]:py-[10px]">
          <div
            className="flex min-w-0 items-center gap-[10px] text-[11px] text-[#617a74] max-[520px]:gap-[6px] max-[520px]:pt-2 max-[520px]:text-[9px]"
            aria-label="Breadcrumb"
          >
            <Link
              className="text-inherit no-underline transition-colors hover:text-[#15594e] hover:underline hover:underline-offset-[3px] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#28675b]"
              to="/dashboard"
            >
              Dashboard
            </Link>
            <span className="text-lg leading-none text-[#94a69e]" aria-hidden="true">
              ›
            </span>
            <strong
              className="overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-bold text-[#233d3d] max-[520px]:max-w-[135px] max-[520px]:text-[9px]"
              aria-current="page"
            >
              {title}
            </strong>
          </div>
          <div className="flex shrink-0 items-center gap-3 max-[520px]:gap-[6px]">
            <div className="flex items-center gap-[10px]">
              <span className="grid size-8 place-items-center rounded-md bg-[#e8f0e7] text-[#28675b] max-[520px]:size-7">
                <Shield size={17} strokeWidth={1.7} />
              </span>
              <span>
                <strong className="block text-[11px] font-bold text-[#263f40] max-[520px]:text-[9px]">
                  {userName}
                </strong>
                <small className="mt-0.5 block max-w-[90px] text-[9px] text-[#71817a] max-[520px]:text-[8px]">
                  {formatRole(userRole)}
                </small>
              </span>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      className="grid size-[34px] shrink-0 place-items-center rounded-[9px] border border-[#dfe7dd] bg-[#fffefa] text-[#526a63] transition-all hover:-translate-y-px hover:border-[#b9d1c2] hover:bg-[#e8f0e7] hover:text-[#15594e] focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#28675b] disabled:cursor-wait disabled:opacity-65 max-[520px]:size-[30px]"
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
                  className="!gap-[10px] !rounded-[11px] !border !border-[rgba(229,241,231,0.16)] !bg-[#173f39] !px-3 !py-[10px] !text-[#f7fbf5] !shadow-[0_12px_28px_rgba(20,49,43,0.24)] [&>svg]:!bg-[#173f39] [&>svg]:!fill-[#173f39]"
                >
                  <span className="grid size-[30px] shrink-0 place-items-center rounded-lg border border-[rgba(229,241,231,0.16)] bg-[rgba(235,248,236,0.1)] text-[#d7edda]" aria-hidden="true">
                    <LogOut size={15} strokeWidth={2} />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <strong className="text-[11px] font-bold">Sign out</strong>
                    <small className="whitespace-nowrap text-[10px] text-[#c7d9d0]">
                      Click to end your session
                    </small>
                  </span>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-6 pb-6 pt-[23px] max-[1050px]:px-[18px] max-[760px]:px-4 max-[760px]:py-5">
          <div className="mb-[14px]">
            <p className="mb-[7px] flex gap-2 font-mono text-[9px] font-semibold uppercase tracking-[0.025em] text-[#28675b]">
              {section} <span className="text-[#83948d]">/</span> {page}
            </p>
            <h1 className="m-0 text-[clamp(26px,2.5vw,32px)] font-semibold leading-[1.15] tracking-[-0.04em] text-[#183638]">
              {title}
            </h1>
            <p className="mb-0 mt-[6px] text-xs leading-[1.5] text-[#71817a]">
              {description}
            </p>
          </div>
          {children}
          <footer className="mt-4 flex gap-[9px] font-mono text-[9px] uppercase text-[#647a73]">
            <span>NQ-204</span>
            <span>/</span>
            <span>All times UTC</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
