import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@components/ui/table";
import { useGet } from "@hooks/useGet";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

type AuditEvent = {
  id: number;
  specialist_request_id: number | null;
  reservation_id: number | null;
  action: string;
  details: Record<string, unknown> | null;
  created_at: string;
  project_name: string;
  actor_name: string;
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
  const { data, isPending, isFetching, isError, error } =
    useGet<AuditEvent[]>("/api/v1/audit-logs");

  return (
    <WorkspaceLayout
      section="Governance"
      page="Audit"
      title="Audit log"
      description="Review who created, reserved, retried, or cancelled specialist bookings and when."
    >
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
                    {event.project_name}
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
