import { useEffect, useState, type FormEvent } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { isAxiosError } from "axios";
import { api } from "@/api/client";
import { useGet } from "@hooks/useGet";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

type PermissionData = {
  roles: string[];
  permissions: string[];
  matrix: Record<string, Record<string, boolean>>;
};

const labels: Record<string, string> = {
  "users.manage": "Manage users",
  "documents.view": "View documents",
  "documents.upload": "Upload documents",
  "documents.review": "Review documents",
  "documents.publish": "Publish versions",
  "documents.resolve": "Resolve conflicts",
  "documents.withdraw": "Withdraw documents",
  "audit.view": "View audit log",
};

function formatRole(role: string) {
  return role.split(/[-_\s]+/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function getErrorMessage(error: unknown) {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Unexpected error.";
}

export default function Permission() {
  const { data, isPending, isError, error } = useGet<PermissionData>("/api/v1/permissions");
  const [matrix, setMatrix] = useState<PermissionData["matrix"]>({});
  const [savedMatrix, setSavedMatrix] = useState<PermissionData["matrix"]>({});
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) {
      setMatrix(data.matrix);
      setSavedMatrix(data.matrix);
    }
  }, [data]);

  const togglePermission = (permission: string, role: string, checked: boolean) => {
    setMatrix((current) => ({
      ...current,
      [permission]: { ...current[permission], [role]: checked },
    }));
    setSaveMessage("");
    setSaveError(false);
  };

  const saveChanges = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaveMessage("");
    setSaveError(false);
    try {
      const response = await api.put<{ message: string }>("/api/v1/permissions", { matrix });
      setSavedMatrix(matrix);
      setSaveMessage(response.data.message);
    } catch (saveFailure) {
      setSaveMessage(`Could not save permissions: ${getErrorMessage(saveFailure)}`);
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  const cancelChanges = () => {
    setMatrix(savedMatrix);
    setSaveMessage("");
    setSaveError(false);
  };

  return (
    <WorkspaceLayout
      section="Administration"
      page="Access"
      title="Role permissions"
      description="Permission changes are saved on the server and enforced by protected API actions."
    >
      <div className="mb-[15px] rounded-md bg-[#fff1dc] px-[15px] py-[13px] text-xs leading-[1.5] text-[#435450]">
        Permissions grant capabilities; project membership and ownership still limit which project data a user can access.
      </div>

      {isPending ? (
        <p className="rounded-md border border-[#dfe1d5] bg-[#fffefa] p-4 text-xs">Loading permissions...</p>
      ) : isError ? (
        <p className="rounded-md border border-red-200 bg-white p-4 text-xs text-red-700" role="alert">
          Could not load permissions: {getErrorMessage(error)}
        </p>
      ) : data ? (
        <form onSubmit={saveChanges}>
          <div className="overflow-x-auto rounded-md border border-[#dfe1d5] bg-[#fffefa]">
            <Table className="w-full min-w-[900px] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="h-[50px] w-[25%] bg-[#e8ecdf] pl-[17px] text-left text-[10px] font-bold text-[#344b49]" scope="col">
                    Permission
                  </TableHead>
                  {data.roles.map((role) => (
                    <TableHead className="h-[50px] bg-[#e8ecdf] px-2 text-center text-[10px] font-bold text-[#344b49]" scope="col" key={role}>
                      {formatRole(role)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.permissions.map((permission) => (
                  <TableRow key={permission}>
                    <TableHead className="h-[48px] border-b border-[#e1e2d9] py-2 pl-[17px] text-left" scope="row">
                      <span className="block text-xs font-bold text-[#2b4444]">{labels[permission] ?? permission}</span>
                      <small className="mt-1 block text-[9px] font-normal text-[#71817a]">{permission}</small>
                    </TableHead>
                    {data.roles.map((role) => (
                      <TableCell className="h-[48px] border-b border-[#e1e2d9] text-center" key={role}>
                        <input
                          className="size-[17px] accent-[#176052] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ac6a]"
                          type="checkbox"
                          checked={Boolean(matrix[permission]?.[role])}
                          disabled={permission === "users.manage" && role === "admin"}
                          onChange={(event) => {
                            const checked = event.currentTarget.checked;
                            togglePermission(permission, role, checked);
                          }}
                          aria-label={`${labels[permission] ?? permission} for ${formatRole(role)}`}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-2 flex min-h-[58px] items-center justify-end gap-3">
            {saveMessage && <p className={`m-0 mr-auto text-[11px] ${saveError ? "text-red-700" : "text-[#28675b]"}`} role={saveError ? "alert" : "status"}>{saveMessage}</p>}
            <button type="button" disabled={saving} className="min-h-[38px] rounded-[5px] border border-[#d6dbce] bg-[#fffefa] px-[17px] text-[11px] font-semibold text-[#334542] disabled:opacity-50" onClick={cancelChanges}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="min-h-[38px] rounded-[5px] border border-[#15594e] bg-[#15594e] px-[17px] text-[11px] font-semibold text-[#fffefa] disabled:opacity-50">
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      ) : null}
    </WorkspaceLayout>
  );
}
