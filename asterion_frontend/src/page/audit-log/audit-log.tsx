import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@components/ui/table";
import { useGet } from "@hooks/useGet";
import { api } from "@/api/client";
import { useAuth } from "@context/AuthProvider";
import { toast } from "sonner";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

type Project = { id: number; code: string; name: string };
type AuditEvent = {
  id: number;
  specialist_request_id: number | null;
  reservation_id: number | null;
  action: string;
  details: Record<string, unknown> | null;
  created_at: string;
  project_name: string | null;
  actor_name: string;
};
type ChainVerification = {
  valid: boolean;
  broken_at: number | null;
  reason: string | null;
  entries_checked: number;
};

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

function formatAction(action: string) {
  return action
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function AuditLog() {
  const { user } = useAuth();
  const [projectId, setProjectId] = useState("");
  const [verification, setVerification] = useState<ChainVerification | null>(null);
  const [busy, setBusy] = useState(false);
  const canVerify = user?.role === "admin";
  const canExport = user?.role === "admin" || user?.role === "project-manager";
  const auditUrl = projectId
    ? `/api/v1/audit-logs?project_id=${encodeURIComponent(projectId)}`
    : "/api/v1/audit-logs";
  const { data, isPending, isFetching, isError, error } = useGet<AuditEvent[]>(auditUrl);
  const projectsQuery = useGet<Project[]>("/api/v1/projects");

  const verifyChain = async () => {
    setBusy(true);
    try {
      const response = await api.get<ChainVerification>("/api/v1/audit-logs/verify");
      setVerification(response.data);
      if (response.data.valid) {
        toast.success(`Audit chain verified (${response.data.entries_checked} entries).`);
      } else {
        toast.error(`Audit chain integrity check failed at entry ${response.data.broken_at ?? "unknown"}.`);
      }
    } catch (requestError) {
      toast.error("Could not verify the audit chain.", {
        description: requestError instanceof Error ? requestError.message : "Verification request failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const exportEvidence = async () => {
    if (!projectId) {
      toast.error("Select a project before exporting its evidence.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.get<Blob>("/api/v1/audit-logs/export", {
        params: { project_id: projectId },
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `project-${projectId}-evidence.zip`;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Project evidence archive downloaded.");
    } catch (requestError) {
      toast.error("Could not export project evidence.", {
        description: requestError instanceof Error ? requestError.message : "Export request failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <WorkspaceLayout
      section="Governance"
      page="Audit"
      title="Audit log"
      description="Review project activity, verify the tamper-evident audit chain, and export signed inspection evidence."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#dfe1d5] bg-[#fffefa] p-3">
        <div className="flex flex-wrap items-center gap-2">
          {canExport && (
            <>
              <label className="sr-only" htmlFor="audit-project-filter">Filter or export by project</label>
              <select
                id="audit-project-filter"
                className="h-9 min-w-[210px] rounded-md border border-[#cfd8ce] bg-white px-2 text-xs text-[#34534c]"
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
              >
                <option value="">All projects</option>
                {(projectsQuery.data ?? []).map((project) => (
                  <option key={project.id} value={project.id}>{project.code} · {project.name}</option>
                ))}
              </select>
              <button type="button" className="min-h-9 rounded-md border border-[#15594e] bg-[#15594e] px-3 text-xs font-semibold text-white disabled:opacity-55" onClick={exportEvidence} disabled={busy || !projectId}>
                Export evidence ZIP
              </button>
            </>
          )}
        </div>
        {canVerify && (
          <button type="button" className="min-h-9 rounded-md border border-[#cfd8ce] bg-white px-3 text-xs font-semibold text-[#34534c] disabled:opacity-55" onClick={verifyChain} disabled={busy}>
            {busy ? "Checking..." : "Verify audit chain"}
          </button>
        )}
        {verification && (
          <p className={`m-0 w-full text-[11px] ${verification.valid ? "text-[#28675b]" : "text-[#b42318]"}`} role="status">
            {verification.valid
              ? `Chain valid · ${verification.entries_checked} events checked`
              : `Chain invalid · ${verification.reason} at entry ${verification.broken_at ?? "unknown"}`}
          </p>
        )}
      </div>
      <div
        className="relative overflow-x-auto rounded-md border border-[#dfe1d5] bg-[#fffefa]"
        aria-busy={isFetching}
      >
        {isFetching && data && (
          <>
            <span
              className="absolute inset-x-0 top-0 z-10 h-[3px] animate-pulse rounded-full bg-gradient-to-r from-[#15594e] to-[#83b49b]"
              aria-hidden="true"
            />
            <span className="sr-only" role="status">Updating audit log</span>
          </>
        )}
        <Table className="w-full min-w-[950px]">
          <TableHeader>
            <TableRow>
              <TableHead className="h-[50px] bg-[#e8ecdf] pl-[17px] text-[10px] font-bold text-[#344b49]" scope="col">
                Time (UTC)
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                User
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Project
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Action
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Request
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Reservation
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] pr-4 text-[10px] font-bold text-[#344b49]" scope="col">
                Details
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]" colSpan={7}>
                  Loading audit events...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#b42318]" colSpan={7} role="alert">
                  Could not load audit log: {error.message}
                </TableCell>
              </TableRow>
            ) : data?.length ? (
              data.map((event) => (
                <TableRow className="hover:bg-[#f7f8f2]" key={event.id}>
                  <TableCell className="h-[58px] border-b border-[#e1e2d9] pl-[17px] py-2 text-[11px] text-[#526a63]">
                    {formatTimestamp(event.created_at)}
                  </TableCell>
                  <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                    {event.actor_name}
                  </TableCell>
                  <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                    {event.project_name ?? "Workspace"}
                  </TableCell>
                  <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] font-semibold text-[#2b4444]">
                    {formatAction(event.action)}
                  </TableCell>
                  <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                    {event.specialist_request_id ?? "—"}
                  </TableCell>
                  <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                    {event.reservation_id ?? "—"}
                  </TableCell>
                  <TableCell className="max-w-[360px] border-b border-[#e1e2d9] pr-4 py-2 text-[11px] text-[#526a63]">
                    {event.details ? JSON.stringify(event.details) : "—"}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]" colSpan={7}>
                  No audit events have been recorded yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </WorkspaceLayout>
  );
}
