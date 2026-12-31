import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useGet } from "@hooks/useGet";
import { usePost } from "@hooks/usePost";
import { toast } from "sonner";

type SpecialistOption = {
  id: number;
  name: string;
  expertise: string;
};

type ReservationPayload = {
  specialist_id: number;
};

type ReservationResponse = {
  id: number;
  specialist_request_id: number;
  specialist_id: number;
  starts_at: string;
  ends_at: string;
  status: string;
};

type ChooseSpecialistProps = {
  requestId?: number;
};

export default function ChooseSpecialist({ requestId }: ChooseSpecialistProps) {
  const { data: specialists } = useGet<SpecialistOption[]>("/api/v1/specialists");
  const [selectedSpecialist, setSelectedSpecialist] = useState<number>();
  const [reservation, setReservation] = useState<ReservationResponse>();
  const confirmationToastId = useRef<string | number | undefined>(undefined);
  const { mutate: reserveSpecialist, isPending } = usePost<
    ReservationPayload,
    ReservationResponse
  >((data) => `/api/v1/specialist-requests/${requestId}/reserve`);

  useEffect(() => {
    if (selectedSpecialist === undefined && specialists?.length) {
      setSelectedSpecialist(specialists[0].id);
    }
  }, [selectedSpecialist, specialists]);

  useEffect(() => {
    if (confirmationToastId.current !== undefined) {
      toast.dismiss(confirmationToastId.current);
      confirmationToastId.current = undefined;
    }
    setReservation(undefined);
  }, [requestId]);

  const submitReservation = (specialistId: number) => {
    if (requestId === undefined) {
      toast.warning("Create a specialist request before reserving.");
      return;
    }

    reserveSpecialist(
      { specialist_id: specialistId },
      {
        onSuccess: (createdReservation) => {
          setReservation(createdReservation);
          toast.success("Reservation confirmed.");
        },
        onError: (error) => {
          console.error("Error reserving specialist:", error);
          const validationMessages = isAxiosError<{
            message?: string;
            errors?: Record<string, string[]>;
          }>(error)
            ? Object.values(error.response?.data.errors ?? {}).flat()
            : [];
          const message =
            (isAxiosError(error) && error.response?.status === 409
              ? "This specialist is already booked for that time."
              : undefined) ??
            validationMessages[0] ??
            (isAxiosError<{ message?: string }>(error)
              ? error.response?.data.message
              : undefined) ??
            "Could not reserve this specialist. Please try again.";
          toast.error(message);
        },
      },
    );
  };

  const handleReserve = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (requestId === undefined) {
      toast.warning("Create a specialist request before reserving.");
      return;
    }
    if (
      selectedSpecialist === undefined ||
      !specialists?.some((specialist) => specialist.id === selectedSpecialist)
    ) {
      toast.warning("Choose a specialist before reserving.");
      return;
    }

    const specialistId = selectedSpecialist;
    confirmationToastId.current = toast.warning(
      "Review the selected specialist before confirming the reservation.",
      {
        duration: Infinity,
        action: {
          label: "Confirm reserve",
          onClick: () => {
            confirmationToastId.current = undefined;
            submitReservation(specialistId);
          },
        },
      },
    );
  };

  const selectSpecialist = (specialistId: number) => {
    setSelectedSpecialist(specialistId);
    if (confirmationToastId.current !== undefined) {
      toast.dismiss(confirmationToastId.current);
      confirmationToastId.current = undefined;
    }
  };

  return (
    <section className="w-full min-w-0 flex-1 rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4">
      <h2 className="mb-3 mt-0 text-sm font-bold text-[#2b4444]">
        2. Choose specialist
      </h2>
      <form onSubmit={handleReserve} className="grid gap-1">
        <fieldset className="m-0 grid gap-1 border-0 p-0">
          <legend className="sr-only">Choose a specialist</legend>
          {specialists?.map((specialist) => {
            const isSelected = selectedSpecialist === specialist.id;
            return (
              <label
                className={`flex min-h-14.5 cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#28675b] ${
                  isSelected
                    ? "border-[#28675b]"
                    : "border-[#dfe1d5] hover:border-[#9fb8a9]"
                }`}
                key={specialist.id}
              >
                <input
                  className="m-0 size-3.25 accent-[#176052]"
                  type="radio"
                  name="specialist"
                  value={specialist.id}
                  checked={isSelected}
                  onChange={() => selectSpecialist(specialist.id)}
                />
                <span>
                  <strong className="block text-xs font-bold text-[#2b4444]">
                    {specialist.name}
                  </strong>
                  <small className="mt-0.75 block text-[9px] text-[#71817a]">
                    {specialist.id} · {specialist.expertise}
                  </small>
                </span>
              </label>
            );
          })}
        </fieldset>
        <button
          className="mt-3 h-9 w-full rounded-md bg-[#15594e] px-4 text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b] disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={isPending || reservation?.status === "CONFIRMED"}
        >
          {isPending
            ? "Reserving..."
            : reservation?.status === "CONFIRMED"
              ? "Reserved"
              : "Reserve"}
        </button>
      </form>
      {reservation && (
        <div className="mt-3 rounded-md border border-[#dfe1d5] bg-white p-3 text-[11px] text-[#2b4444]" role="status">
          <strong>Reservation #{reservation.id}: {reservation.status}</strong>
        </div>
      )}
    </section>
  );
}
