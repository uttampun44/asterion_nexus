import { useEffect, useState } from "react";
import { useGet } from "@hooks/useGet";

type SpecialistOption = {
  id: number;
  name: string;
  expertise: string;
};

export default function ChooseSpecialist() {
  const { data: specialists } = useGet<SpecialistOption[]>("/api/v1/specialists");
  const [selectedSpecialist, setSelectedSpecialist] = useState<number>();

  useEffect(() => {
    if (selectedSpecialist === undefined && specialists?.length) {
      setSelectedSpecialist(specialists[0].id);
    }
  }, [selectedSpecialist, specialists]);
  
  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
  }

  return (
    <section className="w-full min-w-0 flex-1 rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4">
      <h2 className="mb-3 mt-0 text-sm font-bold text-[#2b4444]">
        2. Choose specialist
      </h2>
        <fieldset className="m-0 grid gap-1 border-0 p-0">
       <form onSubmit={onSubmit} className="grid gap-1">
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
       </form>
      </fieldset>
      <button
        className="mt-3 h-9 w-full rounded-md bg-[#15594e] px-4 text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
        type="button"
      >
        Reserve
      </button>
    </section>
  );
}
