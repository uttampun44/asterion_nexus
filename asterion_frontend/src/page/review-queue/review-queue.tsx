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

type ReviewItem = {
  id: number;
  specialist_request_id: number;
  specialist_id: number;
  starts_at: string;
  ends_at: string;
  status: "CONFLICT" | "REFUSED";
  reason: string | null;
  expertise: string;
  project_name: string;
  specialist_name: string;
};

type SpecialistOption = {
  id: number;
  name: string;
  expertise: string;
};

type RetryReservationPayload = {
  requestId: number;
  specialistId: number;
};

type RetryReservationResponse = {
  id: number;
  status: string;
};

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

function getErrorMessage(error: Error) {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data.message ?? error.message;
  }
  return error.message;
}

export default function ReviewQueue() {
  const [selectedSpecialists, setSelectedSpecialists] = useState<Record<number, number>>({});
  const [retryingId, setRetryingId] = useState<number>();
  const {
    data: reviewItems,
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useGet<ReviewItem[]>("/api/v1/reservations/review");
  const { data: specialists } = useGet<SpecialistOption[]>("/api/v1/specialists");
  const { mutate: retryReservation, isPending: isRetrying } = usePost<
    RetryReservationPayload,
    RetryReservationResponse
  >(
    ({ requestId }) => `/api/v1/specialist-requests/${requestId}/reserve`,
  );

  const submitRetry = (item: ReviewItem, specialistId: number) => {
    setRetryingId(item.id);
    retryReservation(
      { requestId: item.specialist_request_id, specialistId },
      {
        onSuccess: () => {
          toast.success("Reservation confirmed.");
          void refetch();
        },
        onError: (requestError) => {
          const message = getErrorMessage(requestError);
          if (isAxiosError(requestError) && requestError.response?.status === 409) {
            toast.warning("That specialist has an overlapping confirmed booking.");
          } else {
            toast.error(`Could not reserve this specialist: ${message}`);
          }
          void refetch();
        },
        onSettled: () => setRetryingId(undefined),
      },
    );
  };

  const handleRetry = (item: ReviewItem) => {
    const specialistId = selectedSpecialists[item.id];
    const specialist = specialists?.find((option) => option.id === specialistId);
    if (!specialist) {
      toast.warning("Choose another specialist before retrying.");
      return;
    }

    toast.warning(
      `Retry request #${item.specialist_request_id} with ${specialist.name}?`,
      {
        duration: Infinity,
        action: {
          label: "Confirm retry",
          onClick: () => submitRetry(item, specialist.id),
        },
      },
    );
  };

  return (
    <WorkspaceLayout
      section="Workspace"
      page="Review"
      title="Review queue"
      description="Resolve open specialist requests with conflicts or eligibility refusals."
    >
      <div
        className="relative overflow-x-auto rounded-md border border-[#dfe1d5] bg-[#fffefa]"
        aria-busy={isFetching}
      >
        {isFetching && reviewItems && (
          <>
            <span
              className="absolute inset-x-0 top-0 z-10 h-[3px] animate-pulse rounded-full bg-gradient-to-r from-[#15594e] to-[#83b49b]"
              aria-hidden="true"
            />
            <span className="sr-only" role="status">Updating review queue</span>
          </>
        )}
        <Table className="w-full min-w-[1050px]">
          <TableHeader>
            <TableRow>
              <TableHead className="h-[50px] bg-[#e8ecdf] pl-[17px] text-[10px] font-bold text-[#344b49]" scope="col">
                Request
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Project
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Expertise
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Attempted specialist
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Dates (UTC)
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]" scope="col">
                Result / reason
              </TableHead>
              <TableHead className="h-[50px] bg-[#e8ecdf] pr-4 text-[10px] font-bold text-[#344b49]" scope="col">
                Retry with another specialist
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]" colSpan={7}>
                  Loading review items...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#b42318]" colSpan={7} role="alert">
                  Could not load review queue: {error.message}
                </TableCell>
              </TableRow>
            ) : reviewItems?.length ? (
              reviewItems.map((item) => {
                const alternatives =
                  specialists?.filter(
                    (specialist) =>
                      specialist.expertise === item.expertise &&
                      specialist.id !== item.specialist_id,
                  ) ?? [];
                return (
                  <TableRow className="hover:bg-[#f7f8f2]" key={item.id}>
                    <TableHead className="h-[58px] border-b border-[#e1e2d9] pl-[17px] text-xs font-bold text-[#2b4444]" scope="row">
                      #{item.specialist_request_id}
                    </TableHead>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {item.project_name}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {item.expertise}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {item.specialist_name}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {formatUtcDateTime(item.starts_at)} – {formatUtcDateTime(item.ends_at)}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      <strong>{item.status}</strong>
                      <span className="mt-1 block">
                        {item.reason ??
                          (item.status === "CONFLICT"
                            ? "Specialist is already booked for this period"
                            : "Eligibility requirements were not met")}
                      </span>
                    </TableCell>
                    <TableCell className="min-w-[220px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {alternatives.length ? (
                        <div className="grid gap-2">
                          <label>
                            <span className="sr-only">
                              Alternative specialist for request {item.specialist_request_id}
                            </span>
                            <select
                              className="min-h-[36px] w-full rounded-[5px] border border-[#d4dacf] bg-[#fffefa] px-2 text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
                              value={selectedSpecialists[item.id] ?? ""}
                              onChange={(event) =>
                                setSelectedSpecialists((current) => ({
                                  ...current,
                                  [item.id]: Number(event.currentTarget.value),
                                }))
                              }
                            >
                              <option value="">Choose specialist</option>
                              {alternatives.map((specialist) => (
                                <option key={specialist.id} value={specialist.id}>
                                  {specialist.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button
                            className="min-h-[34px] rounded-[5px] border border-[#15594e] bg-[#15594e] px-3 text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b] disabled:cursor-not-allowed disabled:opacity-60"
                            type="button"
                            disabled={
                              isRetrying ||
                              !selectedSpecialists[item.id] ||
                              !alternatives.some(
                                (specialist) => specialist.id === selectedSpecialists[item.id],
                              )
                            }
                            onClick={() => handleRetry(item)}
                          >
                            {isRetrying && retryingId === item.id
                              ? "Retrying..."
                              : "Retry reservation"}
                          </button>
                        </div>
                      ) : (
                        <span>No other specialist with this expertise is registered.</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]" colSpan={7}>
                  No conflicts or refusals need review.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </WorkspaceLayout>
  );
}
