import { useEffect } from "react";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";
import { useGet } from "@hooks/useGet";
import ChooseSpecialist from "./choosespecialist";
import { useForm } from "react-hook-form";
import { type specialRequestType, type specialRequestResponseType } from "./specialrequestType";
import { usePost } from "@hooks/usePost";
import { toast } from "sonner";
import { isAxiosError } from "axios";

const fieldClassName =
  "mt-1 h-9 w-full rounded-md border border-[#d4dacf] bg-[#fffefa] px-3 text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]";

function toLocalDateTimeValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

export default function SpecialRequest() {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() + 1);
  startDate.setHours(10, 0, 0, 0);
  const endDate = new Date(startDate);
  endDate.setHours(endDate.getHours() + 2);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<specialRequestType>({
    defaultValues: {
      starts_at: toLocalDateTimeValue(startDate),
      ends_at: toLocalDateTimeValue(endDate),
    },
  });

  const { data: certifications } = useGet("/api/v1/certifications");
  const { data: projects } = useGet("/api/v1/projects");
  const { mutate: createSpecialistRequest } = usePost<
    specialRequestType,
    specialRequestResponseType
  >("/api/v1/specialist-requests");

  useEffect(() => {
    if (Array.isArray(projects) && projects.length > 0 && !getValues("project_id")) {
      setValue("project_id", String(projects[0].id));
    }
    if (
      Array.isArray(certifications) &&
      certifications.length > 0 &&
      !getValues("expertise")
    ) {
      setValue("expertise", certifications[0].name);
    }
  }, [certifications, getValues, projects, setValue]);

  const submitRequest = (data: specialRequestType) => {
    createSpecialistRequest(data, {
      onSuccess: (response) => {
        console.log("Specialist request created:", response);
        toast.success("Specialist request created successfully!");
      },
      onError: (error) => {
        console.error("Error creating specialist request:", error);
        const validationMessages = isAxiosError<{
          message?: string;
          errors?: Record<string, string[]>;
        }>(error)
          ? Object.values(error.response?.data.errors ?? {}).flat()
          : [];
        const message =
          validationMessages[0] ??
          (isAxiosError<{ message?: string }>(error)
            ? error.response?.data.message
            : undefined) ??
          "Failed to create specialist request. Please try again.";
        toast.error(message);
      },
    });
  };

  const showValidationWarning = (formErrors: typeof errors) => {
    const firstError = Object.values(formErrors).find((fieldError) => fieldError?.message)?.message;
    toast.warning(
      typeof firstError === "string"
        ? firstError
        : "Please complete the required fields before submitting.",
    );
  };

  const onSubmit = handleSubmit(
    () => {
      toast.warning("Please review the request details before submitting.", {
        duration: Infinity,
        action: {
          label: "Confirm submit",
          onClick: () => {
            void handleSubmit(submitRequest, showValidationWarning)();
          },
        },
      });
    },
    showValidationWarning,
  );
  return (
    <WorkspaceLayout
      section="Workspace"
      page="Specialists"
      title="Specialist requests"
      description="Request and reserve a specialist for your project."
    >
      <div className="flex gap-4 max-[760px]:flex-col">
        <section className="w-full min-w-0 flex-1 rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4">
          <h2 className="mb-3 mt-0 text-sm font-bold text-[#2b4444]">
            1. Create request
          </h2>
          <form className="grid gap-3" onSubmit={onSubmit}>
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Project
              <select
                className={fieldClassName}
                {...register("project_id", { required: "Choose a project." })}
              >
                {Array.isArray(projects) &&
                  projects.map((project: any) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.name}
                    </option>
                  ))}
              </select>
            </label>
            {errors.project_id && <span className="text-red-500 text-[10px]">Project is required</span>}
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Expertise
              <fieldset className="m-0 grid gap-1 border-0 p-0">
                <legend className="sr-only">Choose a certification</legend>
                <select
                  {...register("expertise", { required: "Choose an expertise." })}
                  className="min-h-[38px] w-full rounded-[5px] border border-[#d4dacf] bg-[#fffefa] px-[10px] text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
                >
                  {Array.isArray(certifications) && certifications.map((cert) => (
                    <option key={cert.id} value={cert.name}>
                      {cert.name}
                    </option>
                  ))}
                </select>
              </fieldset>
            </label>
            {errors.expertise && <span className="text-red-500 text-[10px]">Expertise is required</span>}
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Start
              <input
                className={fieldClassName}
                type="datetime-local"
                {...register("starts_at", {
                  required: "Choose a start time.",
                  validate: (value) =>
                    new Date(value).getTime() > Date.now() ||
                    "Start time must be in the future.",
                })}
              />
            </label>
            {errors.starts_at && <span className="text-red-500 text-[10px]">Start time is required</span>}
            <label className="block text-[10px] font-semibold text-[#344b49]">
              End
              <input
                className={fieldClassName}
                type="datetime-local"
                {...register("ends_at", {
                  required: "Choose an end time.",
                  validate: (value) =>
                    new Date(value).getTime() >
                      new Date(getValues("starts_at")).getTime() ||
                    "End time must be later than start time.",
                })}
              />
            </label>
            {errors.ends_at && <span className="text-red-500 text-[10px]">End time is required</span>}
            <button
              className="h-9 rounded-md bg-[#15594e] px-4 text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
              type="submit"
            >
              Create request
            </button>
          </form>
        </section>

        <ChooseSpecialist />
      </div>

      <div
        className="mt-4 rounded-md bg-[#e2f2e9] px-4 py-3 text-xs leading-1.5 text-[#435450]"
        role="status"
      >
        <strong className="block text-xs font-bold text-[#2b4444]">
          Reservation confirmed
        </strong>
        <span>Alex Morgan is booked for 28 Dec, 10:00 to 12:00.</span>
      </div>

      <p className="mb-2.5 mt-4 text-[9px] text-[#71817a]">
        Other results, shown in the same place:
      </p>
      <div className="grid gap-3.5">
        <div className="rounded-md bg-[#fff1dc] px-4 py-3 text-[11px] leading-1.5 text-[#435450]">
          <strong className="font-bold text-[#2b4444]">
            Time slot unavailable.
          </strong>{" "}
          Choose another specialist or time.
        </div>
        <div className="rounded-md bg-[#fbe6e7] px-4 py-3 text-[11px] leading-1.5 text-[#435450]">
          <strong className="font-bold text-[#2b4444]">Not eligible.</strong>{" "}
          Client has not authorised this specialist.
        </div>
      </div>
    </WorkspaceLayout>
  );
}
