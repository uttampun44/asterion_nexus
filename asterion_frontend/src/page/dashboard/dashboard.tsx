import surveyPlate from "@assets/Suallocation_and_evidence.png";
import WorkspaceLayout from "./WorkspaceLayout";
import { projectMetrics, workQueue, auditEvents } from "./navigation";

const workStatusClasses: Record<string, string> = {
  escalated: "bg-[#fff0d9] text-[#9a5c1f]",
  due: "bg-[#fff0d9] text-[#9a5c1f]",
  pending: "bg-[#e5efe5] text-[#28675b]",
};

export default function Dashboard() {
  return (
    <WorkspaceLayout
      section="Workspace"
      page="Overview"
      title="Project overview"
      description="Knowledge, specialist allocation and field evidence for North Quay Retrofit."
    >
      <section
        className="grid min-h-[131px] grid-cols-[minmax(0,1fr)_175px_1px_180px] items-center gap-[18px] rounded-md bg-[#0e3034] px-5 py-[17px] text-[#f2f4e9] max-[1050px]:grid-cols-[minmax(0,1fr)_135px_1px_150px] max-[1050px]:gap-3 max-[1050px]:px-4 max-[760px]:grid-cols-[minmax(0,1fr)_auto]"
        aria-label="Active project"
      >
        <div className="min-w-0">
          <p className="mb-[7px] font-mono text-[9px] font-medium uppercase tracking-[0.035em] text-[#f3ac6a]">
            Active project <span className="mx-[7px] text-[#a7bcb3]">/</span>{" "}
            NQ-204
          </p>
          <h2 className="m-0 text-[clamp(18px,2vw,23px)] font-semibold leading-[1.2] tracking-[-0.025em]">
            North Quay Retrofit
          </h2>
          <p className="mb-0 mt-[7px] text-[11px] leading-[1.5] text-[#b6c8c0]">
            Review the work that needs a decision and keep an evidence trail.
          </p>
        </div>
        <img
          className="block max-h-[95px] w-full object-contain opacity-80 max-[760px]:hidden"
          src={surveyPlate}
          alt="Layered topographic survey illustration"
        />
        <div className="min-h-[84px] content-center space-y-[5px] border-l border-[rgba(177,205,194,0.22)] pl-[18px] max-[760px]:hidden">
          <strong className="block font-mono text-2xl font-medium leading-none text-[#f3ac6a]">
            01
          </strong>
          <span className="block text-[10px] font-semibold leading-[1.45] text-[#c4d2cb]">
            Approval conflict needs attention
          </span>
        </div>
      </section>

      <section
        className="mt-[13px] grid grid-cols-3 gap-[10px] max-[520px]:grid-cols-1 max-[520px]:gap-2"
        aria-label="Project metrics"
      >
        {projectMetrics.map((metric) => (
          <article
            className="min-h-[102px] rounded-md border border-[#dfe1d5] bg-[#fffefa] px-[17px] pb-[13px] pt-4 max-[520px]:min-h-[84px]"
            key={metric.label}
          >
            <strong className="font-mono text-[22px] font-medium leading-none text-[#28675b]">
              {metric.value}
            </strong>
            <h3 className="mb-0 mt-[5px] text-[11px] font-bold text-[#314a49]">
              {metric.label}
            </h3>
            <p className="mb-0 mt-[5px] text-[10px] text-[#71817a]">
              {metric.detail}
            </p>
          </article>
        ))}
      </section>

      <div className="mt-[13px] grid grid-cols-[minmax(0,1.7fr)_minmax(230px,0.9fr)] gap-[10px] max-[1050px]:grid-cols-[minmax(0,1.5fr)_minmax(215px,0.9fr)] max-[760px]:grid-cols-1">
        <section
          className="min-w-0 rounded-md border border-[#dfe1d5] bg-[#fffefa] px-4 pb-[10px] pt-[15px]"
          id="review-queue"
        >
          <div>
            <h2 className="m-0 text-sm font-bold text-[#2b4444]">
              Steward work queue
            </h2>
            <p className="mb-0 mt-1 text-[10px] text-[#71817a]">
              Actions assigned to your role
            </p>
          </div>
          <ul className="mb-0 mt-[5px] list-none p-0">
            {workQueue.map((item) => (
              <li
                className="flex min-h-[55px] items-center justify-between gap-3 border-b border-[#e1e2d9] last:border-b-0"
                key={item.title}
              >
                <div>
                  <h3 className="m-0 text-[10px] font-bold leading-[1.4] text-[#364d4d]">
                    {item.title}
                  </h3>
                  <p className="mb-0 mt-[3px] text-[9px] leading-[1.4] text-[#71817a]">
                    {item.detail}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-[5px] px-[7px] py-[5px] text-[8px] font-bold leading-none ${
                    workStatusClasses[item.tone]
                  }`}
                >
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="min-w-0 rounded-md border border-[#dfe1d5] bg-[#fffefa] px-4 pb-[10px] pt-[15px]"
          id="audit-log"
        >
          <div>
            <h2 className="m-0 text-sm font-bold text-[#2b4444]">
              Latest audit events
            </h2>
            <p className="mb-0 mt-1 text-[10px] text-[#71817a]">
              Events visible in this project
            </p>
          </div>
          <ul className="mb-0 mt-[5px] list-none p-0">
            {auditEvents.map((event) => (
              <li
                className="grid min-h-[55px] content-center border-b border-[#e1e2d9] last:border-b-0"
                key={event.title}
              >
                <h3 className="m-0 text-[10px] font-bold leading-[1.4] text-[#364d4d]">
                  {event.title}
                </h3>
                <p className="mb-0 mt-[3px] text-[9px] leading-[1.4] text-[#71817a]">
                  {event.detail}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
