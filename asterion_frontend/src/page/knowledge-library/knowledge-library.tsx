import { useMemo, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { FileText, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { useGet } from "@/hooks/useGet";
import { useAuth } from "@context/AuthProvider";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

type Project = { id: number; name: string; code: string };
type Review = {
  id: number;
  reviewer_id: number;
  outcome: "APPROVE" | "REJECT";
  comment: string | null;
  is_steward_resolution: boolean;
  reviewer?: { id: number; name: string };
};
type Contribution = {
  id: number;
  contributor_id: number;
  source_organisation: string | null;
  effective_from: string | null;
  withdrawn_at: string | null;
  withdrawal_reason: string | null;
  contributor?: { id: number; name: string };
};
type DocumentVersion = {
  id: number;
  version_number: number;
  variant_region: string | null;
  variant_of_version_id: number | null;
  original_file_name: string;
  summary: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CONFLICT";
  resolution_rationale?: string | null;
  submitted_by: number;
  submitter?: { id: number; name: string };
  contribution?: Contribution;
  reviews?: Review[];
};
type KnowledgeResource = {
  id: number;
  title: string;
  description: string | null;
  current_version_id: number | null;
  project: Project;
  versions: DocumentVersion[];
  current_version?: DocumentVersion | null;
};
type ResourcePage = { data: KnowledgeResource[] };

function errorMessage(error: unknown): string {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Unexpected error.";
}

function buttonClass(primary = false) {
  return `min-h-9 rounded-md border px-3 text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-55 ${
    primary
      ? "border-[#15594e] bg-[#15594e] text-[#fffefa] hover:bg-[#10483f]"
      : "border-[#cfd8ce] bg-[#fffefa] text-[#34534c] hover:bg-[#edf3ec]"
  }`;
}

export default function KnowledgeLibrary() {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase() ?? "";
  const isSteward = role === "knowledge-steward";
  const isReviewer = role === "knowledge-reviewer";
  const canCreate = isSteward || role === "engineer";
  const canReview = isReviewer;
  const canResolve = isSteward;
  const canWithdraw = isSteward;

  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [initialSummary, setInitialSummary] = useState("");
  const [initialRegion, setInitialRegion] = useState("");
  const [initialFile, setInitialFile] = useState<File | null>(null);
  const [revisionFiles, setRevisionFiles] = useState<Record<number, File | null>>({});
  const [revisionSummaries, setRevisionSummaries] = useState<Record<number, string>>({});
  const [revisionRegions, setRevisionRegions] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState("");
  const projectsQuery = useGet<Project[]>("/api/v1/projects");
  const resourcesQuery = useGet<ResourcePage>(
    `/api/v1/resources?search=${encodeURIComponent(search)}`,
  );
  const projects = projectsQuery.data ?? [];
  const resources = resourcesQuery.data?.data ?? [];
  const normalizedSearch = search.trim().toLowerCase();
  const visibleResources = useMemo(
    () =>
      normalizedSearch
        ? resources.filter((resource) =>
            `${resource.title} ${resource.description ?? ""} ${resource.project.name} ${resource.versions
              .map((version) => `${version.summary ?? ""} ${version.variant_region ?? ""}`)
              .join(" ")}`
              .toLowerCase()
              .includes(normalizedSearch),
          )
        : resources,
    [normalizedSearch, resources],
  );

  const refresh = async () => {
    await resourcesQuery.refetch();
  };

  const createResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!initialFile || !projectId) {
      toast.error("Choose a project and a document file.");
      return;
    }

    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("summary", initialSummary);
    formData.append("variant_region", initialRegion);
    formData.append("file", initialFile);
    setBusy("create");

    try {
      await api.post("/api/v1/resources", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setTitle("");
      setDescription("");
      setInitialSummary("");
      setInitialRegion("");
      setInitialFile(null);
      toast.success("Resource submitted for review.");
      await refresh();
    } catch (error) {
      toast.error("Could not create resource.", { description: errorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  const submitRevision = async (event: FormEvent<HTMLFormElement>, resource: KnowledgeResource) => {
    event.preventDefault();
    const file = revisionFiles[resource.id];
    const summary = revisionSummaries[resource.id]?.trim();
    if (!file || !summary) {
      toast.error("Add a revision summary and select a document.");
      return;
    }

    const form = event.currentTarget;
    const region = String(new FormData(form).get("variant_region") ?? "");
    const variantOf = String(new FormData(form).get("variant_of_version_id") ?? "");
    const formData = new FormData();
    formData.append("summary", summary);
    formData.append("variant_region", region);
    if (variantOf) formData.append("variant_of_version_id", variantOf);
    formData.append("file", file);
    setBusy(`revision-${resource.id}`);
    try {
      await api.post(`/api/v1/resources/${resource.id}/revisions`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setRevisionFiles((current) => ({ ...current, [resource.id]: null }));
      setRevisionSummaries((current) => ({ ...current, [resource.id]: "" }));
      setRevisionRegions((current) => ({ ...current, [resource.id]: "" }));
      form.reset();
      toast.success("Revision submitted for review.");
      await refresh();
    } catch (error) {
      toast.error("Could not submit revision.", { description: errorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  const recordReview = async (
    resource: KnowledgeResource,
    version: DocumentVersion,
    outcome: "APPROVE" | "REJECT",
  ) => {
    setBusy(`review-${version.id}`);
    try {
      await api.post(`/api/v1/resources/${resource.id}/versions/${version.id}/reviews`, {
        outcome,
      });
      toast.success("Review decision recorded.");
      await refresh();
    } catch (error) {
      toast.error("Could not record review.", { description: errorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  const resolveConflict = async (
    resource: KnowledgeResource,
    version: DocumentVersion,
    outcome: "APPROVE" | "REJECT",
  ) => {
    const rationale = window.prompt("Enter the rationale for resolving this conflict:");
    if (!rationale?.trim()) return;

    setBusy(`resolve-${version.id}`);
    try {
      await api.post(`/api/v1/resources/${resource.id}/versions/${version.id}/resolve`, {
        outcome,
        rationale,
      });
      toast.success("Review conflict resolved.");
      await refresh();
    } catch (error) {
      toast.error("Could not resolve conflict.", { description: errorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  const withdrawContribution = async (
    resource: KnowledgeResource,
    version: DocumentVersion,
    contribution: Contribution,
  ) => {
    const reason = window.prompt("Why should this contribution be withdrawn?");
    if (!reason?.trim()) return;

    setBusy(`withdraw-${contribution.id}`);
    try {
      await api.post(
        `/api/v1/resources/${resource.id}/contributions/${contribution.id}/withdraw`,
        { reason },
      );
      toast.success(`Version ${version.version_number} contribution withdrawn.`);
      await refresh();
    } catch (error) {
      toast.error("Could not withdraw contribution.", { description: errorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  const downloadVersion = async (resource: KnowledgeResource, version: DocumentVersion) => {
    setBusy(`download-${version.id}`);
    try {
      const response = await api.get(
        `/api/v1/resources/${resource.id}/versions/${version.id}/download`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = version.original_file_name;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Could not download document.", { description: errorMessage(error) });
    } finally {
      setBusy("");
    }
  };

  return (
    <WorkspaceLayout
      section="Workspace"
      page="Knowledge management"
      title="Knowledge library"
      description="Search project guidance, submit controlled revisions, review decisions, and retain withdrawal history."
    >
      <div className="mb-4 rounded-md border border-[#e4d4b8] bg-[#fff8e9] px-4 py-3 text-xs leading-relaxed text-[#5b5344]">
        Review policy: each version needs two independent reviewer decisions. Conflicting
        decisions remain unpublished until a knowledge steward resolves them. Documents are
        stored privately and downloaded only through authenticated access.
      </div>

      {canCreate && (
        <form
          className="mb-5 grid gap-3 rounded-lg border border-[#dfe5da] bg-[#fffefa] p-4 md:grid-cols-2"
          onSubmit={createResource}
        >
          <div className="md:col-span-2">
            <h2 className="m-0 flex items-center gap-2 text-sm font-bold text-[#214440]">
              <Upload size={16} aria-hidden="true" /> Add a knowledge resource
            </h2>
            <p className="mb-0 mt-1 text-[11px] text-[#71817a]">
              New documents are pending until two reviewers agree.
            </p>
          </div>
          <label className="grid gap-1 text-xs font-semibold text-[#405a52]">
            Project
            <select
              required
              value={projectId}
              onChange={(event) => setProjectId(event.currentTarget.value)}
              className="min-h-10 rounded-md border border-[#d4dacf] bg-white px-3 text-xs"
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.code} — {project.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#405a52]">
            Resource title
            <input
              required
              value={title}
              onChange={(event) => setTitle(event.currentTarget.value)}
              className="min-h-10 rounded-md border border-[#d4dacf] px-3 text-xs"
              maxLength={255}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#405a52]">
            Description
            <input
              value={description}
              onChange={(event) => setDescription(event.currentTarget.value)}
              className="min-h-10 rounded-md border border-[#d4dacf] px-3 text-xs"
              maxLength={5000}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#405a52]">
            Regional variant (optional)
            <input
              value={initialRegion}
              onChange={(event) => setInitialRegion(event.currentTarget.value)}
              className="min-h-10 rounded-md border border-[#d4dacf] px-3 text-xs"
              maxLength={120}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#405a52]">
            Initial revision summary (optional)
            <input
              value={initialSummary}
              onChange={(event) => setInitialSummary(event.currentTarget.value)}
              className="min-h-10 rounded-md border border-[#d4dacf] px-3 text-xs"
              maxLength={5000}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#405a52]">
            Document file (PDF, DOC, DOCX; max 10 MB)
            <input
              required
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(event) => setInitialFile(event.currentTarget.files?.[0] ?? null)}
              className="min-h-10 rounded-md border border-[#d4dacf] bg-white px-3 py-2 text-xs"
            />
          </label>
          <div className="flex items-end md:col-span-2">
            <button type="submit" className={buttonClass(true)} disabled={busy === "create"}>
              {busy === "create" ? "Submitting..." : "Submit resource"}
            </button>
            {projectsQuery.isError && (
              <span className="ml-3 text-xs text-red-700" role="alert">
                Could not load projects: {errorMessage(projectsQuery.error)}
              </span>
            )}
          </div>
        </form>
      )}

      <label className="mb-3 flex max-w-[520px] items-center gap-2 rounded-md border border-[#dce3d8] bg-[#fffefa] px-3">
        <Search size={16} className="text-[#668078]" aria-hidden="true" />
        <span className="sr-only">Search resources, revisions, and regions</span>
        <input
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder="Search resources, revisions, and regional variants"
          className="min-h-10 w-full border-0 bg-transparent text-xs outline-none"
        />
      </label>

      {resourcesQuery.isPending ? (
        <p className="rounded-md border border-[#dfe5da] bg-[#fffefa] p-4 text-xs text-[#526a63]">
          Loading knowledge resources...
        </p>
      ) : resourcesQuery.isError ? (
        <p className="rounded-md border border-red-200 bg-white p-4 text-xs text-red-700" role="alert">
          Could not load knowledge resources: {errorMessage(resourcesQuery.error)}
        </p>
      ) : visibleResources.length === 0 ? (
        <p className="rounded-md border border-[#dfe5da] bg-[#fffefa] p-4 text-xs text-[#526a63]">
          No resources match this search.
        </p>
      ) : (
        <div className="grid gap-4">
          {visibleResources.map((resource) => (
            <article
              key={resource.id}
              className="rounded-lg border border-[#dfe5da] bg-[#fffefa] p-4"
            >
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf0e9] pb-3">
                <div>
                  <p className="m-0 font-mono text-[10px] uppercase text-[#668078]">
                    {resource.project.code} · {resource.project.name}
                  </p>
                  <h2 className="mb-0 mt-1 text-base font-bold text-[#214440]">{resource.title}</h2>
                  {resource.description && (
                    <p className="mb-0 mt-1 text-xs text-[#71817a]">{resource.description}</p>
                  )}
                </div>
                {resource.current_version && (
                  <button
                    className={buttonClass()}
                    type="button"
                    disabled={busy === `download-${resource.current_version.id}`}
                    onClick={() => downloadVersion(resource, resource.current_version!)}
                  >
                    {busy === `download-${resource.current_version.id}` ? "Preparing..." : "Download current"}
                  </button>
                )}
              </header>

              <div className="mt-3 grid gap-3">
                {resource.versions.map((version) => {
                  const contribution = version.contribution;
                  const contributionWithdrawn =
                    !!contribution?.effective_from &&
                    new Date(contribution.effective_from).getTime() <= Date.now();
                  const reviewerIds =
                    version.reviews?.filter((review) => !review.is_steward_resolution).map((review) => review.reviewer_id) ?? [];
                  const alreadyReviewed =
                    version.reviews?.some((review) => review.reviewer_id === user?.id) ?? false;
                  return (
                    <section
                      key={version.id}
                      className="rounded-md border border-[#e7ebe3] bg-[#fbfcf8] p-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-[#34534c]">
                            <FileText size={14} aria-hidden="true" />
                            Version {version.version_number}
                            {version.variant_region ? ` · ${version.variant_region}` : ""}
                            {resource.current_version_id === version.id ? " · Current approved" : ""}
                          </h3>
                          <p className="mb-0 mt-1 text-[11px] text-[#71817a]">
                            {version.original_file_name} · {version.submitter?.name ?? "Contributor"} ·{" "}
                            <span className="font-semibold">{version.status}</span>
                          </p>
                          {version.summary && (
                            <p className="mb-0 mt-1 text-xs text-[#526a63]">{version.summary}</p>
                          )}
                          {version.reviews?.map((review) => (
                            <p className="mb-0 mt-1 text-[10px] text-[#71817a]" key={review.id}>
                              {review.is_steward_resolution ? "Steward resolution" : "Reviewer"}:{" "}
                              {review.outcome} — {review.reviewer?.name ?? "Reviewer"}
                              {review.comment ? ` · ${review.comment}` : ""}
                            </p>
                          ))}
                          {version.status === "PENDING" && (
                            <p className="mb-0 mt-1 text-[10px] text-[#8a6b32]">
                              {reviewerIds.length}/2 independent decisions recorded
                            </p>
                          )}
                          {version.resolution_rationale && (
                            <p className="mb-0 mt-1 text-[10px] text-[#526a63]">
                              Steward rationale: {version.resolution_rationale}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            className={buttonClass()}
                            type="button"
                            disabled={busy === `download-${version.id}` || contributionWithdrawn}
                            onClick={() => downloadVersion(resource, version)}
                          >
                            Download
                          </button>
                          {canReview && version.status === "PENDING" && !alreadyReviewed && (
                            <>
                              <button
                                className={buttonClass(true)}
                                type="button"
                                disabled={busy === `review-${version.id}`}
                                onClick={() => recordReview(resource, version, "APPROVE")}
                              >
                                Approve
                              </button>
                              <button
                                className={buttonClass()}
                                type="button"
                                disabled={busy === `review-${version.id}`}
                                onClick={() => recordReview(resource, version, "REJECT")}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {canResolve && version.status === "CONFLICT" && (
                            <>
                              <button
                                className={buttonClass(true)}
                                type="button"
                                disabled={busy === `resolve-${version.id}`}
                                onClick={() => resolveConflict(resource, version, "APPROVE")}
                              >
                                Resolve: approve
                              </button>
                              <button
                                className={buttonClass()}
                                type="button"
                                disabled={busy === `resolve-${version.id}`}
                                onClick={() => resolveConflict(resource, version, "REJECT")}
                              >
                                Resolve: reject
                              </button>
                            </>
                          )}
                          {canWithdraw && contribution && !contributionWithdrawn && (
                            <button
                              className={buttonClass()}
                              type="button"
                              disabled={busy === `withdraw-${contribution.id}`}
                              onClick={() => withdrawContribution(resource, version, contribution)}
                            >
                              Withdraw contribution
                            </button>
                          )}
                        </div>
                      </div>
                      {contribution && (
                        <p className="mb-0 mt-2 text-[10px] text-[#71817a]">
                          Contribution by {contribution.contributor?.name ?? "Contributor"}
                          {contributionWithdrawn
                            ? ` · Withdrawn: ${contribution.withdrawal_reason ?? "No reason recorded"}`
                            : ""}
                        </p>
                      )}
                    </section>
                  );
                })}
              </div>

              {(canCreate || role === "engineer") && (
                <form
                  className="mt-3 grid gap-2 border-t border-[#edf0e9] pt-3 md:grid-cols-2"
                  onSubmit={(event) => submitRevision(event, resource)}
                >
                  <label className="grid gap-1 text-[11px] font-semibold text-[#405a52]">
                    Revision summary
                    <input
                      required
                      value={revisionSummaries[resource.id] ?? ""}
                      onChange={(event) => {
                        const value = event.currentTarget.value;
                        setRevisionSummaries((current) => ({
                          ...current,
                          [resource.id]: value,
                        }));
                      }}
                      className="min-h-9 rounded-md border border-[#d4dacf] px-3 text-xs"
                      maxLength={5000}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-semibold text-[#405a52]">
                    Regional variant (optional)
                    <input
                      name="variant_region"
                      value={revisionRegions[resource.id] ?? ""}
                      onChange={(event) => {
                        const value = event.currentTarget.value;
                        setRevisionRegions((current) => ({
                          ...current,
                          [resource.id]: value,
                        }));
                      }}
                      className="min-h-9 rounded-md border border-[#d4dacf] px-3 text-xs"
                      maxLength={120}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-semibold text-[#405a52]">
                    Variant based on (optional)
                    <select
                      name="variant_of_version_id"
                      defaultValue=""
                      className="min-h-9 rounded-md border border-[#d4dacf] bg-white px-3 text-xs"
                    >
                      <option value="">Not a regional variant</option>
                      {resource.versions.map((item) => (
                        <option key={item.id} value={item.id}>
                          Version {item.version_number}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-[11px] font-semibold text-[#405a52]">
                    Revised file (PDF, DOC, DOCX; max 10 MB)
                    <input
                      required
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0] ?? null;
                        setRevisionFiles((current) => ({
                          ...current,
                          [resource.id]: file,
                        }));
                      }}
                      className="min-h-9 rounded-md border border-[#d4dacf] bg-white px-3 py-2 text-xs"
                    />
                  </label>
                  <div className="md:col-span-2">
                    <button
                      className={buttonClass(true)}
                      type="submit"
                      disabled={busy === `revision-${resource.id}`}
                    >
                      {busy === `revision-${resource.id}` ? "Submitting..." : "Submit revision"}
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </WorkspaceLayout>
  );
}
