import { useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@components/ui/table";
import { useGet } from "@hooks/useGet";
import { usePost } from "@hooks/usePost";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

type Reservation = {
  id: number;
  specialist_request_id: number;
  specialist_id: number;
  starts_at: string;
  ends_at: string;
  status: string;
  expertise: string;
  project_name: string;
  specialist_name: string;
};

type CancelReservationResponse = Pick<
  Reservation,
  "id" | "specialist_request_id" | "specialist_id" | "starts_at" | "ends_at" | "status"
>;

function parseUtcDateTime(value: string) {
  const withTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value.replace(" ", "T")}Z`;
  return new Date(withTimezone);
}

function formatUtcDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(parseUtcDateTime(value));
}

export default function Reservations() {
  const [cancellingId, setCancellingId] = useState<number>();
  const { data, isPending, isFetching, isError, error, refetch } =
    useGet<Reservation[]>("/api/v1/reservations");
  const { mutate: cancelReservation, isPending: isCancelling } = usePost<
    { reservationId: number },
    CancelReservationResponse
  >(({ reservationId }) => `/api/v1/reservations/${reservationId}/cancel`);

  const handleCancel = (reservation: Reservation) => {
    if (
      reservation.status !== "CONFIRMED" ||
      parseUtcDateTime(reservation.starts_at).getTime() <= Date.now()
    ) {
      return;
    }

    toast.warning(
      `Cancel confirmed reservation #${reservation.id}? Its specialist request will reopen.`,
      {
        duration: Infinity,
        action: {
          label: "Confirm cancel",
          onClick: () => {
            setCancellingId(reservation.id);
            cancelReservation(
              { reservationId: reservation.id },
              {
                onSuccess: () => {
                  toast.success("Reservation cancelled. The request is open again.");
                  void refetch();
                },
                onError: (requestError) => {
                  const message = isAxiosError<{ message?: string }>(requestError)
                    ? requestError.response?.data.message ?? requestError.message
                    : requestError.message;
                  toast.error(`Could not cancel this reservation: ${message}`);
                },
                onSettled: () => setCancellingId(undefined),
              },
            );
          },
        },
      },
    );
  };

  return (
    <WorkspaceLayout
      section="Workspace"
      page="Bookings"
      title="Reservations"
      description="Review specialist bookings for your projects and cancel future confirmed reservations."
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
            <span className="sr-only" role="status">
              Updating reservations
            </span>
          </>
        )}
        <Table className="w-full min-w-[950px]">
          <TableHeader>
            <TableRow>
              <TableHead className="h-[50px] bg-[#e8ecdf] pl-[17px] text-[10px] font-bold text-[#344b49]" scope="col">
                Reservation
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Project
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Specialist
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Expertise
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Starts (UTC)
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Ends (UTC)
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Status
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] pr-4 text-[10px] font-bold text-[#344b49]" scope="col">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]" colSpan={8}>
                  Loading reservations...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#b42318]" colSpan={8} role="alert">
                  Could not load reservations: {error.message}
                </TableCell>
              </TableRow>
            ) : data?.length ? (
              data.map((reservation) => {
                const canCancel =
                  reservation.status === "CONFIRMED" &&
                  parseUtcDateTime(reservation.starts_at).getTime() > Date.now();
                return (
                  <TableRow className="hover:bg-[#f7f8f2]" key={reservation.id}>
                    <TableHead className="h-[58px] border-b border-[#e1e2d9] pl-[17px] text-xs font-bold text-[#2b4444]" scope="row">
                      #{reservation.id}
                    </TableHead>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {reservation.project_name}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {reservation.specialist_name}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {reservation.expertise}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {formatUtcDateTime(reservation.starts_at)}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {formatUtcDateTime(reservation.ends_at)}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] font-semibold text-[#526a63]">
                      {reservation.status}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] pr-4 py-2 text-[11px] text-[#526a63]">
                      {canCancel ? (
                        <button
                          className="min-h-[34px] rounded-[5px] border border-[#a84b42] px-3 text-[11px] font-bold text-[#8b3029] transition-colors hover:bg-[#fff3f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a84b42] disabled:cursor-wait disabled:opacity-60"
                          type="button"
                          disabled={isCancelling}
                          onClick={() => handleCancel(reservation)}
                        >
                          {isCancelling && cancellingId === reservation.id
                            ? "Cancelling..."
                            : "Cancel"}
                        </button>
                      ) : reservation.status === "CONFIRMED" ? (
                        <span>Started</span>
                      ) : (
                        <span aria-label="No action">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]" colSpan={8}>
                  No reservations found for your projects.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </WorkspaceLayout>
  );
}
