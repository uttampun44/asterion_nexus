import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { isAxiosError } from "axios";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api/client";
import { useGet } from "@/hooks/useGet";
import { useAuth } from "@context/AuthProvider";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";
import {
  loadCachedProjects,
  loadInspectionDrafts,
  saveCachedProjects,
  saveInspectionDraft,
  type CachedProject,
  type InspectionDraft,
  type InspectionFinding,
} from "./inspectionStore";

type Project = CachedProject;
type InspectionRecord = {
  id: number;
  client_uuid: string;
  project_id: number;
  title: string;
  inspection_date: string;
  site_location: string | null;
  notes: string | null;
  findings: InspectionFinding[];
  status: "DRAFT" | "SIGNED";
  revision: number;
  client_name: string | null;
  client_organisation: string | null;
  signed_at: string | null;
  signed_record_hash: string | null;
  conflicts: { id: number; status: string; resolution: string | null }[];
};
type InspectionPage = { data: InspectionRecord[] };

function messageFrom(error: unknown): string {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Unexpected error.";
}

function makeUuid(): string {
  return crypto.randomUUID();
}

function buttonClass(primary = false): string {
  return `inline-flex min-h-9 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold disabled:cursor-wait disabled:opacity-55 ${
    primary
      ? "border-[#15594e] bg-[#15594e] text-[#fffefa] hover:bg-[#10483f]"
      : "border-[#cfd8ce] bg-[#fffefa] text-[#34534c] hover:bg-[#edf3ec]"
  }`;
}

function newDraft(projectId: number): InspectionDraft {
  return {
    clientUuid: makeUuid(),
    projectId,
    remoteId: null,
    remoteStatus: null,
    baseRevision: 1,
    title: "",
    inspectionDate: new Date().toISOString().slice(0, 10),
    siteLocation: "",
    notes: "",
    findings: [],
    evidence: [],
    clientName: "",
    clientOrganisation: "",
    signature: null,
    conflict: null,
    updatedAt: new Date().toISOString(),
  };
}

export default function Inspections() {
  const { user } = useAuth();
  const projectsQuery = useGet<Project[]>("/api/v1/projects");
  const inspectionsQuery = useGet<InspectionPage>("/api/v1/inspections");
  const [cachedProjects, setCachedProjects] = useState<Project[]>([]);
  const [drafts, setDrafts] = useState<InspectionDraft[]>([]);
  const [draft, setDraft] = useState<InspectionDraft | null>(null);
  const [projectId, setProjectId] = useState("");
  const [loadingLocal, setLoadingLocal] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [correctionNotes, setCorrectionNotes] = useState("");
  const [correctionFinding, setCorrectionFinding] = useState("");
  const [correctionUuid, setCorrectionUuid] = useState(makeUuid);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const role = user?.role?.toLowerCase() ?? "";
  const isManager = role === "project-manager" || role === "admin";
  const canEditInspection = isManager || role === "engineer";
  const isSigned = draft?.remoteStatus === "SIGNED";
  const projects = projectsQuery.data ?? cachedProjects;
  const serverInspections = inspectionsQuery.data?.data ?? [];
  const selectedProjectName = useMemo(
    () => projects.find((project) => project.id === draft?.projectId)?.name ?? "Project",
    [draft?.projectId, projects],
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadInspectionDrafts(), loadCachedProjects()])
      .then(([savedDrafts, savedProjects]) => {
        if (!active) return;
        setDrafts(savedDrafts);
        setCachedProjects(savedProjects);
        setDraft(savedDrafts[0] ?? null);
      })
      .catch((error: unknown) => toast.error("Could not load offline inspection records.", { description: messageFrom(error) }))
      .finally(() => {
        if (active) setLoadingLocal(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!projectsQuery.data) return;
    saveCachedProjects(projectsQuery.data).catch((error: unknown) => {
      toast.error("Project list could not be cached for offline use.", { description: messageFrom(error) });
    });
  }, [projectsQuery.data]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!draft?.signature) return;

    const image = new Image();
    const objectUrl = URL.createObjectURL(draft.signature);
    image.onload = () => {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      toast.error("Saved signature image could not be displayed.");
    };
    image.src = objectUrl;
  }, [draft?.clientUuid, draft?.signature]);

  const persistDraft = (next: InspectionDraft) => {
    const updated = { ...next, updatedAt: new Date().toISOString() };
    setDraft(updated);
    setDrafts((existing) => {
      const withoutCurrent = existing.filter((item) => item.clientUuid !== updated.clientUuid);
      return [updated, ...withoutCurrent].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    });
    saveInspectionDraft(updated).catch((error: unknown) => {
      toast.error("Inspection changes could not be saved on this device.", { description: messageFrom(error) });
    });
  };

  const updateDraft = (changes: Partial<InspectionDraft>) => {
    if (!draft || isSigned) return;
    persistDraft({ ...draft, ...changes });
  };

  const createDraft = () => {
    if (!canEditInspection) {
      toast.error("Your role can view inspections but cannot create or edit them.");
      return;
    }
    const project = Number(projectId);
    if (!project) {
      toast.error("Choose an available project before starting an inspection.");
      return;
    }
    const next = newDraft(project);
    persistDraft(next);
  };

  const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!draft || isSigned) return;
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const context = canvas.getContext("2d");
    if (!context) return;
    drawingRef.current = true;
    canvas.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(
      ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    );
  };

  const drawSignature = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    const context = canvas.getContext("2d");
    if (!context) return;
    context.strokeStyle = "#183638";
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineTo(
      ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    );
    context.stroke();
  };

  const finishDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    event.currentTarget.toBlob((blob) => {
      if (blob && draft && !isSigned) updateDraft({ signature: blob });
    }, "image/png");
  };

  const addFinding = () => {
    updateDraft({
      findings: [
        ...(draft?.findings ?? []),
        { id: makeUuid(), description: "", outcome: "OBSERVATION", notes: "" },
      ],
    });
  };

  const updateFinding = (id: string, changes: Partial<InspectionFinding>) => {
    if (!draft) return;
    updateDraft({ findings: draft.findings.map((item) => item.id === id ? { ...item, ...changes } : item) });
  };

  const addEvidence = (event: FormEvent<HTMLInputElement>) => {
    if (!draft) return;
    const files = Array.from(event.currentTarget.files ?? []);
    if (!files.length) return;
    const accepted = files.filter((file) => /\.(jpe?g|png|pdf)$/i.test(file.name) && file.size <= 10 * 1024 * 1024);
    if (accepted.length !== files.length) {
      toast.error("Some files were skipped. Use JPG, PNG, or PDF files no larger than 10 MB.");
    }
    if (!accepted.length) {
      event.currentTarget.value = "";
      return;
    }
    updateDraft({
      evidence: [
        ...draft.evidence,
        ...accepted.map((file) => ({ clientUuid: makeUuid(), file, uploaded: false })),
      ],
    });
    event.currentTarget.value = "";
  };

  const recordConflict = (error: unknown, current: InspectionDraft) => {
    if (!isAxiosError<{ message?: string; conflict?: { id: number; submitted_payload?: Record<string, unknown> }; server_snapshot?: Record<string, unknown> }>(error)
      || error.response?.status !== 409) {
      return false;
    }
    const response = error.response.data;
    if (!response.conflict) return false;
    persistDraft({
      ...current,
      conflict: {
        id: response.conflict.id,
        message: response.message ?? "This offline version conflicts with the server record.",
        submitted: response.conflict.submitted_payload ?? current,
        server: response.server_snapshot ?? null,
      },
    });
    toast.error("Sync conflict retained. The server record has not been overwritten.");
    return true;
  };

  const syncDraft = async () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.inspectionDate || !draft.findings.length
      || draft.findings.some((finding) => !finding.description.trim())) {
      toast.error("Add an inspection title, date, and at least one complete finding before syncing.");
      return;
    }
    if (draft.signature && (!draft.clientName.trim() || !draft.clientOrganisation.trim())) {
      toast.error("Enter the client representative's name and organisation before sending the signature.");
      return;
    }
    if (!navigator.onLine) {
      toast.error("You are offline. The inspection remains saved on this device.");
      return;
    }
    if (draft.conflict && !draft.conflict.resolution) {
      toast.error("Resolve the retained conflict before retrying sync.");
      return;
    }
    if (draft.remoteStatus === "SIGNED" && !draft.conflict) {
      toast.info("This signed inspection is already synchronized and read-only.");
      return;
    }
    setSyncing(true);
    let current = draft;
    try {
      if (!current.remoteId) {
        const response = await api.post<{ inspection: InspectionRecord }>(
          `/api/v1/projects/${current.projectId}/inspections`,
          {
            client_uuid: current.clientUuid,
            title: current.title,
            inspection_date: current.inspectionDate,
            site_location: current.siteLocation || null,
            notes: current.notes || null,
            findings: current.findings,
          },
        );
        current = {
          ...current,
          remoteId: response.data.inspection.id,
          baseRevision: response.data.inspection.revision,
          remoteStatus: response.data.inspection.status,
        };
        persistDraft(current);
      } else {
        const response = await api.patch<{ inspection: InspectionRecord }>(
          `/api/v1/inspections/${current.remoteId}`,
          {
            base_revision: current.baseRevision,
            client_revision_uuid: makeUuid(),
            title: current.title,
            inspection_date: current.inspectionDate,
            site_location: current.siteLocation || null,
            notes: current.notes || null,
            findings: current.findings,
          },
        );
        current = {
          ...current,
          baseRevision: response.data.inspection.revision,
          remoteStatus: response.data.inspection.status,
        };
        persistDraft(current);
      }

      for (const evidence of current.evidence.filter((item) => !item.uploaded)) {
        const formData = new FormData();
        formData.append("client_uuid", evidence.clientUuid);
        formData.append("file", evidence.file, evidence.file.name);
        await api.post(`/api/v1/inspections/${current.remoteId}/evidence`, formData);
        current = {
          ...current,
          baseRevision: current.baseRevision + 1,
          evidence: current.evidence.map((item) => item.clientUuid === evidence.clientUuid ? { ...item, uploaded: true } : item),
        };
        persistDraft(current);
      }

      const signature = current.signature;
      if (signature && current.clientName.trim() && current.clientOrganisation.trim()) {
        const latest = await api.get<{ inspection: InspectionRecord }>(`/api/v1/inspections/${current.remoteId}`);
        current = {
          ...current,
          baseRevision: latest.data.inspection.revision,
          remoteStatus: latest.data.inspection.status,
        };
        const formData = new FormData();
        formData.append("base_revision", String(current.baseRevision));
        formData.append("client_revision_uuid", makeUuid());
        formData.append("client_name", current.clientName);
        formData.append("client_organisation", current.clientOrganisation);
        formData.append("signature", new File([signature], "signature.png", { type: "image/png" }));
        const response = await api.post<{ inspection: InspectionRecord }>(
          `/api/v1/inspections/${current.remoteId}/sign`,
          formData,
        );
        current = {
          ...current,
          baseRevision: response.data.inspection.revision,
          remoteStatus: response.data.inspection.status,
        };
      }

      persistDraft(current);
      await inspectionsQuery.refetch();
      toast.success(current.remoteStatus === "SIGNED" ? "Inspection signed and synchronized." : "Inspection synchronized.");
    } catch (error) {
      if (!recordConflict(error, current)) {
        toast.error("Inspection sync failed; your device copy is preserved.", { description: messageFrom(error) });
      }
    } finally {
      setSyncing(false);
    }
  };

  const resolveConflict = async (resolution: "KEEP_SIGNED_ORIGINAL" | "LINK_CORRECTION") => {
    if (!draft?.remoteId || !draft.conflict) return;
    try {
      await api.post(`/api/v1/inspections/${draft.remoteId}/conflicts/${draft.conflict.id}/resolve`, { resolution });
      persistDraft({
        ...draft,
        remoteStatus: "SIGNED",
        conflict: { ...draft.conflict, resolution },
      });
      await inspectionsQuery.refetch();
      toast.success(resolution === "LINK_CORRECTION"
        ? "Linked correction appended. The signed original remains unchanged."
        : "Conflict closed; the signed original remains unchanged.");
    } catch (error) {
      toast.error("Could not resolve this sync conflict.", { description: messageFrom(error) });
    }
  };

  const submitCorrection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft?.remoteId || !correctionNotes.trim() || !correctionFinding.trim()) return;
    try {
      await api.post(`/api/v1/inspections/${draft.remoteId}/corrections`, {
        client_uuid: correctionUuid,
        notes: correctionNotes,
        findings: [{
          id: makeUuid(),
          description: correctionFinding,
          outcome: "OBSERVATION",
          notes: null,
        }],
      });
      setCorrectionNotes("");
      setCorrectionFinding("");
      setCorrectionUuid(makeUuid());
      await inspectionsQuery.refetch();
      toast.success("Linked correction appended. The signed original remains unchanged.");
    } catch (error) {
      toast.error("Could not append the linked correction.", { description: messageFrom(error) });
    }
  };

  const loadExisting = (record: InspectionRecord) => {
    const project = projects.find((item) => item.id === record.project_id);
    if (!project) {
      toast.error("This project is not available in your current access list.");
      return;
    }
    const existing = drafts.find((item) => item.remoteId === record.id);
    if (existing) {
      setDraft(existing);
      return;
    }
    const readOnlyDraft: InspectionDraft = {
      ...newDraft(record.project_id),
      clientUuid: record.client_uuid,
      remoteId: record.id,
      remoteStatus: record.status,
      baseRevision: record.revision,
      title: record.title,
      inspectionDate: record.inspection_date,
      siteLocation: record.site_location ?? "",
      notes: record.notes ?? "",
      findings: record.findings ?? [],
      clientName: record.client_name ?? "",
      clientOrganisation: record.client_organisation ?? "",
      updatedAt: new Date().toISOString(),
    };
    setDraft(readOnlyDraft);
    if (record.status === "SIGNED") {
      toast.info("Signed inspections are read-only. Add a linked correction instead of editing the original.");
    }
  };

  const isEditable = canEditInspection && Boolean(draft) && !isSigned && !draft?.conflict?.resolution;

  return (
    <WorkspaceLayout
      section="Field work"
      page="Inspection"
      title="Field inspections"
      description="Record site findings offline, capture client sign-off on this device, and synchronize without replacing signed evidence."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#dfe1d5] bg-[#fffefa] px-4 py-3">
        <div>
          <strong className="block text-xs text-[#263f40]">{online ? "Online" : "Offline"} field mode</strong>
          <span className="text-[11px] text-[#71817a]">
            {drafts.length} device record{drafts.length === 1 ? "" : "s"} queued or saved
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="h-9 min-w-[190px] rounded-md border border-[#cfd8ce] bg-white px-2 text-xs text-[#34534c]"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            aria-label="Project for new inspection"
          >
            <option value="">Choose project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>{project.code} · {project.name}</option>
            ))}
          </select>
          <button type="button" className={buttonClass()} onClick={createDraft} disabled={!canEditInspection}>
            <Plus size={14} /> New inspection
          </button>
          <button type="button" className={buttonClass(true)} onClick={syncDraft} disabled={!draft || !canEditInspection || syncing || !online || isSigned}>
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
            {syncing ? "Syncing..." : "Sync this record"}
          </button>
        </div>
      </div>

      {projectsQuery.isError && !cachedProjects.length && (
        <p className="mb-4 rounded-md border border-[#f1c7bd] bg-[#fff6f3] p-3 text-xs text-[#a33c2c]" role="alert">
          Project access could not be loaded or restored from this device. Reconnect before creating a draft.
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <section className="min-w-0 rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4">
          {loadingLocal ? (
            <p className="text-xs text-[#71817a]" role="status">Loading device records…</p>
          ) : !draft ? (
            <p className="text-xs text-[#71817a]">Choose a project and start an inspection. Drafts are stored on this device automatically.</p>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-[#e4e6dc] pb-3">
                <div>
                  <p className="m-0 font-mono text-[9px] uppercase text-[#28675b]">{selectedProjectName}</p>
                  <h2 className="mb-0 mt-1 text-lg font-semibold text-[#183638]">
                    {draft.title || "Untitled inspection"}
                  </h2>
                </div>
                <span className={`rounded px-2 py-1 font-mono text-[9px] font-semibold ${isSigned ? "bg-[#e3efe4] text-[#28675b]" : "bg-[#f3eedc] text-[#795a1f]"}`}>
                  {isSigned ? "SIGNED · READ ONLY" : draft.remoteId ? "SERVER DRAFT" : "DEVICE DRAFT"}
                </span>
              </div>

              {drafts.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-2" aria-label="Device inspection records">
                  {drafts.map((item) => (
                    <button
                      type="button"
                      key={item.clientUuid}
                      className={`rounded-md border px-2.5 py-2 text-left text-[10px] ${item.clientUuid === draft.clientUuid ? "border-[#15594e] bg-[#edf3ec]" : "border-[#dfe1d5] bg-white"}`}
                      onClick={() => setDraft(item)}
                    >
                      <span className="block max-w-[190px] truncate font-semibold text-[#34534c]">{item.title || "Untitled inspection"}</span>
                      <span className="text-[#71817a]">{item.remoteStatus ?? "Not synced"} · {item.updatedAt.slice(0, 10)}</span>
                    </button>
                  ))}
                </div>
              )}

              <fieldset disabled={!isEditable} className="grid gap-3 border-0 p-0 disabled:opacity-80">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                    Inspection title
                    <input className="h-9 rounded border border-[#cfd8ce] px-2 text-xs text-[#263f40]" value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} required />
                  </label>
                  <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                    Date
                    <input className="h-9 rounded border border-[#cfd8ce] px-2 text-xs text-[#263f40]" type="date" value={draft.inspectionDate} onChange={(event) => updateDraft({ inspectionDate: event.target.value })} required />
                  </label>
                </div>
                <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                  Site location
                  <input className="h-9 rounded border border-[#cfd8ce] px-2 text-xs text-[#263f40]" value={draft.siteLocation} onChange={(event) => updateDraft({ siteLocation: event.target.value })} />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                  Inspection notes
                  <textarea className="min-h-20 rounded border border-[#cfd8ce] p-2 text-xs text-[#263f40]" value={draft.notes} onChange={(event) => updateDraft({ notes: event.target.value })} />
                </label>

                <div className="rounded border border-[#e2e5dc] p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="m-0 text-xs font-semibold text-[#263f40]">Findings</h3>
                    <button type="button" className={buttonClass()} onClick={addFinding}><Plus size={13} /> Add finding</button>
                  </div>
                  {draft.findings.length === 0 && <p className="text-[10px] text-[#71817a]">Add at least one finding before synchronizing.</p>}
                  <div className="grid gap-2">
                    {draft.findings.map((finding, index) => (
                      <div className="grid gap-2 rounded bg-[#f7f8f2] p-2 sm:grid-cols-[minmax(0,1fr)_150px_34px]" key={finding.id}>
                        <label className="grid gap-1 text-[9px] font-semibold text-[#526a63]">
                          Finding {index + 1}
                          <input className="h-8 rounded border border-[#cfd8ce] bg-white px-2 text-[11px]" value={finding.description} onChange={(event) => updateFinding(finding.id, { description: event.target.value })} />
                        </label>
                        <label className="grid gap-1 text-[9px] font-semibold text-[#526a63]">
                          Outcome
                          <select className="h-8 rounded border border-[#cfd8ce] bg-white px-2 text-[11px]" value={finding.outcome} onChange={(event) => updateFinding(finding.id, { outcome: event.target.value as InspectionFinding["outcome"] })}>
                            <option value="PASS">Pass</option>
                            <option value="FAIL">Fail</option>
                            <option value="OBSERVATION">Observation</option>
                            <option value="NOT_APPLICABLE">Not applicable</option>
                          </select>
                        </label>
                        <button
                          type="button"
                          className="mt-4 grid size-8 place-items-center rounded border border-[#e2c7bd] bg-white text-[#a33c2c]"
                          aria-label={`Remove finding ${index + 1}`}
                          onClick={() => updateDraft({ findings: draft.findings.filter((item) => item.id !== finding.id) })}
                        >
                          <Trash2 size={14} />
                        </button>
                        <label className="grid gap-1 text-[9px] font-semibold text-[#526a63] sm:col-span-3">
                          Finding notes
                          <input className="h-8 rounded border border-[#cfd8ce] bg-white px-2 text-[11px]" value={finding.notes} onChange={(event) => updateFinding(finding.id, { notes: event.target.value })} />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                  Evidence files (JPG, PNG, PDF; max 10 MB each)
                  <input className="text-xs" type="file" accept=".jpg,.jpeg,.png,.pdf" multiple onChange={addEvidence} />
                </label>
                {draft.evidence.length > 0 && (
                  <ul className="m-0 grid gap-1 pl-5 text-[10px] text-[#526a63]">
                    {draft.evidence.map((item) => (
                      <li key={item.clientUuid} className="flex items-center justify-between gap-2">
                        <span className="truncate">{item.file.name} · {item.uploaded ? "synced" : "queued locally"}</span>
                        {!item.uploaded && (
                          <button
                            type="button"
                            className="text-[#a33c2c] underline"
                            onClick={() => updateDraft({ evidence: draft.evidence.filter((file) => file.clientUuid !== item.clientUuid) })}
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>

              <div className="mt-4 grid gap-3 rounded border border-[#dfe1d5] bg-[#f9faf5] p-3">
                <div>
                  <h3 className="m-0 text-xs font-semibold text-[#263f40]">Client sign-off on this device</h3>
                  <p className="mb-0 mt-1 text-[10px] text-[#71817a]">Enter the client representative details and draw their signature. Signing locks the original record.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                    Client name
                    <input disabled={!isEditable} className="h-9 rounded border border-[#cfd8ce] bg-white px-2 text-xs disabled:bg-[#f0f1eb]" value={draft.clientName} onChange={(event) => updateDraft({ clientName: event.target.value })} />
                  </label>
                  <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                    Organisation
                    <input disabled={!isEditable} className="h-9 rounded border border-[#cfd8ce] bg-white px-2 text-xs disabled:bg-[#f0f1eb]" value={draft.clientOrganisation} onChange={(event) => updateDraft({ clientOrganisation: event.target.value })} />
                  </label>
                </div>
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={180}
                  className={`h-32 w-full touch-none rounded border border-dashed border-[#9aafa3] bg-white ${isEditable ? "cursor-crosshair" : "cursor-not-allowed"}`}
                  aria-label="Client signature pad"
                  onPointerDown={startDrawing}
                  onPointerMove={drawSignature}
                  onPointerUp={finishDrawing}
                  onPointerCancel={finishDrawing}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-[#71817a]">{draft.signature ? "Signature saved on this device" : "Signature not captured"}</span>
                  {!isSigned && (
                    <button
                      type="button"
                      className={buttonClass()}
                      onClick={() => {
                        const canvas = canvasRef.current;
                        if (!canvas) return;
                        canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
                        updateDraft({ signature: null });
                      }}
                    >
                      Clear signature
                    </button>
                  )}
                </div>
              </div>

              {isSigned && draft.remoteId && (
                <div className="mt-4 rounded border border-[#b8d2bf] bg-[#eef5ed] p-3 text-[11px] text-[#34534c]">
                  <strong>Signed record is read-only.</strong> To correct it, sync an offline conflict and append a linked correction; the signed original and evidence remain unchanged.
                </div>
              )}
              {isSigned && draft.remoteId && canEditInspection && (
                <form className="mt-3 grid gap-2 rounded border border-[#dfe1d5] bg-[#fffefa] p-3" onSubmit={submitCorrection}>
                  <h3 className="m-0 text-xs font-semibold text-[#263f40]">Add linked correction</h3>
                  <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                    Correction note
                    <textarea className="min-h-16 rounded border border-[#cfd8ce] p-2 text-xs" minLength={3} maxLength={10000} required value={correctionNotes} onChange={(event) => setCorrectionNotes(event.target.value)} />
                  </label>
                  <label className="grid gap-1 text-[10px] font-semibold text-[#526a63]">
                    Finding to append
                    <input className="h-9 rounded border border-[#cfd8ce] px-2 text-xs" maxLength={2000} required value={correctionFinding} onChange={(event) => setCorrectionFinding(event.target.value)} />
                  </label>
                  <div>
                    <button className={buttonClass(true)} type="submit" disabled={!online}>
                      <Plus size={14} /> Append correction
                    </button>
                    {!online && <p className="mb-0 mt-1 text-[9px] text-[#71817a]">Direct corrections require a connection; offline updates are kept in the sync queue.</p>}
                  </div>
                </form>
              )}

              {draft.conflict && (
                <div className="mt-4 rounded border border-[#e4c49b] bg-[#fff9ed] p-3">
                  <h3 className="m-0 text-xs font-semibold text-[#694c1d]">Sync conflict retained</h3>
                  <p className="mb-2 mt-1 text-[10px] text-[#705a35]">{draft.conflict.message}</p>
                  <div className="grid gap-2 md:grid-cols-2">
                    <pre className="max-h-48 overflow-auto rounded bg-white p-2 text-[9px] text-[#526a63]">Submitted copy{"\n"}{JSON.stringify(draft.conflict.submitted, null, 2)}</pre>
                    <pre className="max-h-48 overflow-auto rounded bg-white p-2 text-[9px] text-[#526a63]">Server copy{"\n"}{JSON.stringify(draft.conflict.server, null, 2)}</pre>
                  </div>
                  {draft.conflict.resolution ? (
                    <p className="mb-0 mt-2 text-[10px] font-semibold text-[#28675b]">Resolved: {draft.conflict.resolution === "LINK_CORRECTION" ? "linked correction appended" : "signed original retained"}.</p>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {isManager && (
                        <button type="button" className={buttonClass()} onClick={() => resolveConflict("KEEP_SIGNED_ORIGINAL")}>
                          Keep signed original
                        </button>
                      )}
                      {!isManager && role === "engineer" && (
                        <button type="button" className={buttonClass(true)} onClick={() => resolveConflict("LINK_CORRECTION")}>
                          Add linked correction
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        <aside className="grid gap-4">
          <section className="rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="m-0 text-sm font-semibold text-[#183638]">Server records</h2>
              <button type="button" className={buttonClass()} onClick={() => inspectionsQuery.refetch()} disabled={!online || inspectionsQuery.isFetching}>
                <RefreshCw size={13} className={inspectionsQuery.isFetching ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
            {inspectionsQuery.isError ? (
              <p className="text-[10px] text-[#a33c2c]" role="alert">Could not load server records: {messageFrom(inspectionsQuery.error)}</p>
            ) : serverInspections.length ? (
              <div className="grid gap-2">
                {serverInspections.map((record) => (
                  <button
                    type="button"
                    key={record.id}
                    className="rounded border border-[#e2e5dc] p-2 text-left hover:bg-[#f7f8f2]"
                    onClick={() => loadExisting(record)}
                  >
                    <span className="block text-[11px] font-semibold text-[#34534c]">{record.title}</span>
                    <span className="mt-1 block text-[9px] text-[#71817a]">{record.inspection_date} · {record.status} · Rev {record.revision}</span>
                    {record.status === "SIGNED" && <span className="mt-1 block break-all font-mono text-[8px] text-[#28675b]">Record hash: {record.signed_record_hash}</span>}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-[#71817a]">No server records available. Device drafts remain available above.</p>
            )}
          </section>
          <section className="rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4 text-[10px] leading-5 text-[#526a63]">
            <h2 className="m-0 text-xs font-semibold text-[#263f40]">Offline and evidence safeguards</h2>
            <ul className="mb-0 mt-2 grid gap-1 pl-4">
              <li>Drafts, signatures, and pending evidence are stored in this browser’s IndexedDB.</li>
              <li>Retrying sync uses stable client identifiers to avoid duplicate records.</li>
              <li>Signed originals are immutable; conflicts retain both submitted and server snapshots.</li>
              <li>Device storage is local to this browser and is not a substitute for server backup.</li>
            </ul>
            {draft?.remoteId && (
              <p className="mb-0 mt-2 break-all font-mono text-[8px]">Record {draft.remoteId} · Base revision {draft.baseRevision}</p>
            )}
          </section>
        </aside>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {draft ? `${draft.title || "Inspection"} saved on device. ${online ? "Online." : "Offline."}` : "No inspection selected."}
      </div>
    </WorkspaceLayout>
  );
}
