import { useState } from "react";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";
import { useGet } from "@hooks/useGet";

const specialists = [
  { id: "AG-001", name: "Alex Morgan", expertise: "Vibration analysis" },
  { id: "AG-002", name: "Nina Patel", expertise: "Vibration analysis" },
  { id: "AG-003", name: "Tom Evans", expertise: "Vibration analysis" },
];

const fieldClassName =
  "mt-1 h-9 w-full rounded-md border border-[#d4dacf] bg-[#fffefa] px-3 text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]";

export default function SpecialRequest() {
  const [selectedSpecialist, setSelectedSpecialist] = useState(specialists[0].id);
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
                {Array.isArray(projects) && projects.map((project: any) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[10px] font-semibold text-[#344b49]">
              Expertise
              <input
                className={fieldClassName}
                type="text"
                defaultValue="Vibration analysis"
              />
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
            {specialists.map((specialist) => {
              const isSelected = selectedSpecialist === specialist.id;
              return (
                <label
                  className={`flex min-h-[58px] cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#28675b] ${
                    isSelected
                      ? "border-[#28675b]"
                      : "border-[#dfe1d5] hover:border-[#9fb8a9]"
                  }`}
                  key={specialist.id}
                >
                  <input
                    className="m-0 size-[13px] accent-[#176052]"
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
                    <small className="mt-[3px] block text-[9px] text-[#71817a]">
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
        className="mt-4 rounded-md bg-[#e2f2e9] px-4 py-3 text-xs leading-[1.5] text-[#435450]"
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
        <div className="rounded-md bg-[#fff1dc] px-4 py-3 text-[11px] leading-[1.5] text-[#435450]">
          <strong className="font-bold text-[#2b4444]">
            Time slot unavailable.
          </strong>{" "}
          Choose another specialist or time.
        </div>
        <div className="rounded-md bg-[#fbe6e7] px-4 py-3 text-[11px] leading-[1.5] text-[#435450]">
          <strong className="font-bold text-[#2b4444]">Not eligible.</strong>{" "}
          Client has not authorised this specialist.
        </div>
      </div>
    </WorkspaceLayout>
  );
}
