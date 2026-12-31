import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { api } from "@/api/client";
import { useGet } from "@/hooks/useGet";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

type Project = { id: number; code: string; name: string };
type Member = { id: number; name: string; email: string; roles: { id: number; name: string }[] };
type ProjectMembers = { members: Member[]; available_users: Omit<Member, "roles">[] };

function message(error: unknown): string {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Unexpected error.";
}

export default function ProjectMembers() {
  const queryClient = useQueryClient();
  const projectsQuery = useGet<Project[]>("/api/v1/projects");
  const projects = projectsQuery.data ?? [];
  const [selectedProject, setSelectedProject] = useState("");
  const projectId = selectedProject || String(projects[0]?.id ?? "");
  const [userId, setUserId] = useState("");
  const [busy, setBusy] = useState("");
  const membersQuery = useQuery<ProjectMembers, Error>({
    queryKey: ["project-members", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const response = await api.get<ProjectMembers>(`/api/v1/projects/${projectId}/members`);
      return response.data;
    },
  });

  const reload = async () => {
    await queryClient.invalidateQueries({ queryKey: ["project-members", projectId] });
  };

  const addMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userId || !projectId) return;
    setBusy("add");
    try {
      await api.post(`/api/v1/projects/${projectId}/members`, { user_id: userId });
      setUserId("");
      await reload();
    } catch (error) {
      window.alert(`Could not add project member: ${message(error)}`);
    } finally {
      setBusy("");
    }
  };

  const removeMember = async (member: Member) => {
    if (!window.confirm(`Remove ${member.name} from this project?`)) return;
    setBusy(`remove-${member.id}`);
    try {
      await api.delete(`/api/v1/projects/${projectId}/members/${member.id}`);
      await reload();
    } catch (error) {
      window.alert(`Could not remove project member: ${message(error)}`);
    } finally {
      setBusy("");
    }
  };

  const selectedProjectInfo = projects.find((project) => String(project.id) === projectId);

  return (
    <WorkspaceLayout
      section="Governance"
      page="Project access"
      title="Project team"
      description="Assign project membership separately from a user’s system role."
    >
      <div className="grid gap-4 rounded-lg border border-[#dfe5da] bg-[#fffefa] p-4">
        <label className="grid max-w-xl gap-1 text-xs font-semibold text-[#405a52]">
          Project
          <select
            value={projectId}
            onChange={(event) => {
              setSelectedProject(event.currentTarget.value);
              setUserId("");
            }}
            className="min-h-10 rounded-md border border-[#d4dacf] bg-white px-3 text-xs"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.code} — {project.name}
              </option>
            ))}
          </select>
        </label>

        {projectsQuery.isError ? (
          <p className="m-0 text-xs text-red-700" role="alert">
            Could not load projects: {message(projectsQuery.error)}
          </p>
        ) : !projectsQuery.isPending && projects.length === 0 ? (
          <p className="m-0 text-xs text-[#526a63]">No projects are assigned to your account.</p>
        ) : (
          <>
            <h2 className="m-0 text-sm font-bold text-[#214440]">
              {selectedProjectInfo?.name ?? "Project members"}
            </h2>
            <form className="flex flex-wrap gap-2" onSubmit={addMember}>
              <label className="min-w-[220px] flex-1">
                <span className="sr-only">User to add</span>
                <select
                  required
                  value={userId}
                  onChange={(event) => setUserId(event.currentTarget.value)}
                  className="min-h-10 w-full rounded-md border border-[#d4dacf] bg-white px-3 text-xs"
                >
                  <option value="">Select a user to add</option>
                  {membersQuery.data?.available_users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} — {user.email}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                disabled={!userId || busy === "add"}
                className="min-h-10 rounded-md border border-[#15594e] bg-[#15594e] px-4 text-xs font-semibold text-white disabled:opacity-50"
              >
                {busy === "add" ? "Adding..." : "Add member"}
              </button>
            </form>

            {membersQuery.isPending ? (
              <p className="m-0 text-xs text-[#526a63]">Loading project members...</p>
            ) : membersQuery.isError ? (
              <p className="m-0 text-xs text-red-700" role="alert">
                Could not load project members: {message(membersQuery.error)}
              </p>
            ) : membersQuery.data?.members.length ? (
              <ul className="m-0 grid list-none gap-2 p-0">
                {membersQuery.data.members.map((member) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e7ebe3] bg-[#fbfcf8] px-3 py-2"
                    key={member.id}
                  >
                    <span className="text-xs text-[#34534c]">
                      <strong>{member.name}</strong> · {member.email} ·{" "}
                      {member.roles.map((role) => role.name).join(", ") || "No role"}
                    </span>
                    <button
                      type="button"
                      disabled={busy === `remove-${member.id}`}
                      onClick={() => removeMember(member)}
                      className="min-h-8 rounded-md border border-[#cfd8ce] bg-white px-3 text-xs text-[#34534c] disabled:opacity-50"
                    >
                      {busy === `remove-${member.id}` ? "Removing..." : "Remove"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-xs text-[#526a63]">No additional members have been assigned.</p>
            )}
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
