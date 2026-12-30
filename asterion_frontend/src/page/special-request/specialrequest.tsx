import { useState } from "react";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";
import { useGet } from "@hooks/useGet";

const fieldClassName =
  "mt-1 h-9 w-full rounded-md border border-[#d4dacf] bg-[#fffefa] px-3 text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]";

export default function SpecialRequest() {
  const { data: specialists } = useGet("/api/v1/specialists");
  const { data: certifications } = useGet("/api/v1/certifications");
  const [selectedSpecialist, setSelectedSpecialist] = useState(() =>
    Array.isArray(specialists) ? specialists[0]?.id : undefined,
  );
  const [selectedCertification, setSelectedCertification] = useState(() =>
    Array.isArray(certifications) ? certifications[0]?.id : undefined,
  );
  const { data: projects } = useGet("/api/v1/projects");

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
          <form className="grid gap-3">
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Project
              <select className={fieldClassName} defaultValue="north-quay">
                {Array.isArray(projects) &&
                  projects.map((project: any) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Expertise
              <fieldset className="m-0 grid gap-1 border-0 p-0">
                <legend className="sr-only">Choose a certification</legend>
                <select
                  className="min-h-[38px] w-full rounded-[5px] border border-[#d4dacf] bg-[#fffefa] px-[10px] text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
                  value={selectedCertification ?? ""}
                  onChange={(event) =>
                    setSelectedCertification(event.target.value)
                  }
                >
                  {Array.isArray(certifications) && certifications.map((cert) => (
                    <option key={cert.id} value={cert.id}>
                      {cert.name}
                    </option>
                  ))}
                </select>
              </fieldset>
            </label>
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Start
              <input
                className={fieldClassName}
                type="datetime-local"
                defaultValue="2026-12-28T10:00"
              />
            </label>
            <label className="block text-[10px] font-semibold text-[#344b49]">
              End
              <input
                className={fieldClassName}
                type="datetime-local"
                defaultValue="2026-12-28T12:00"
              />
            </label>
            <button
              className="h-9 rounded-md bg-[#15594e] px-4 text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
              type="button"
            >
              Create request
            </button>
          </form>
        </section>

        <section className="w-full min-w-0 flex-1 rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4">
          <h2 className="mb-3 mt-0 text-sm font-bold text-[#2b4444]">
            2. Choose specialist
          </h2>
          <fieldset className="m-0 grid gap-1 border-0 p-0">
            <legend className="sr-only">Choose a specialist</legend>
            {Array.isArray(specialists) &&
              specialists.map((specialist) => {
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
                      onChange={() => setSelectedSpecialist(specialist.id)}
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
            className="mt-3 h-9 w-full rounded-md bg-[#15594e] px-4 text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
            type="button"
          >
            Reserve
          </button>
        </section>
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
