import surveyPlate from "@assets/Suallocation_and_evidence.png";
import WorkspaceLayout from "./WorkspaceLayout";
import { projectMetrics, workQueue, auditEvents } from "./navigation";


export default function Dashboard() {

  return (
    <WorkspaceLayout
      section="Workspace"
      page="Overview"
      title="Project overview"
      description="Knowledge, specialist allocation and field evidence for North Quay Retrofit."
    >
      <section className="active-project-card" aria-label="Active project">
        <div className="active-project-copy">
          <p className="active-project-eyebrow">Active project <span>/</span> NQ-204</p>
          <h2>North Quay Retrofit</h2>
          <p>Review the work that needs a decision and keep an evidence trail.</p>
        </div>
        <img
          className="active-project-art"
          src={surveyPlate}
          alt="Layered topographic survey illustration"
        />
        <div className="active-project-alert">
          <strong>01</strong>
          <span>Approval conflict needs attention</span>
        </div>
      </section>

      <section className="project-metrics" aria-label="Project metrics">
        {projectMetrics.map((metric) => (
          <article className="metric-card" key={metric.label}>
            <strong>{metric.value}</strong>
            <h3>{metric.label}</h3>
            <p>{metric.detail}</p>
          </article>
        ))}
      </section>

      <div className="workspace-activity-grid">
        <section className="workspace-card" id="review-queue">
          <div className="workspace-card-heading">
            <h2>Steward work queue</h2>
            <p>Actions assigned to your role</p>
          </div>
          <ul className="work-queue-list">
            {workQueue.map((item) => (
              <li className="work-queue-item" key={item.title}>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </div>
                <span className={`work-status status-${item.tone}`}>
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="workspace-card" id="audit-log">
          <div className="workspace-card-heading">
            <h2>Latest audit events</h2>
            <p>Events visible in this project</p>
          </div>
          <ul className="audit-event-list">
            {auditEvents.map((event) => (
              <li className="audit-event" key={event.title}>
                <h3>{event.title}</h3>
                <p>{event.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
