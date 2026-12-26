import { useState, type FormEvent } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";

const roles = [
  "Admin",
  "Knowledge Steward",
  "Engineer",
  "Knowledge Reviewer",
  "Project Manager",
] as const;

type Role = (typeof roles)[number];
type PermissionKey =
  | "users.manage"
  | "documents.view"
  | "documents.upload"
  | "documents.review"
  | "documents.publish"
  | "documents.resolve"
  | "documents.withdraw"
  | "audit.view";
type PermissionMatrix = Record<PermissionKey, Record<Role, boolean>>;

const permissionRows: { key: PermissionKey; label: string }[] = [
  { key: "users.manage", label: "Manage users" },
  { key: "documents.view", label: "View documents" },
  { key: "documents.upload", label: "Upload documents" },
  { key: "documents.review", label: "Review documents" },
  { key: "documents.publish", label: "Publish versions" },
  { key: "documents.resolve", label: "Resolve conflicts" },
  { key: "documents.withdraw", label: "Withdraw documents" },
  { key: "audit.view", label: "View audit log" },
];

const initialPermissions: PermissionMatrix = {
  "users.manage": {
    Admin: true,
    "Knowledge Steward": false,
    Engineer: false,
    "Knowledge Reviewer": false,
    "Project Manager": false,
  },
  "documents.view": {
    Admin: false,
    "Knowledge Steward": true,
    Engineer: true,
    "Knowledge Reviewer": true,
    "Project Manager": true,
  },
  "documents.upload": {
    Admin: false,
    "Knowledge Steward": true,
    Engineer: true,
    "Knowledge Reviewer": false,
    "Project Manager": false,
  },
  "documents.review": {
    Admin: false,
    "Knowledge Steward": false,
    Engineer: false,
    "Knowledge Reviewer": true,
    "Project Manager": false,
  },
  "documents.publish": {
    Admin: false,
    "Knowledge Steward": false,
    Engineer: false,
    "Knowledge Reviewer": true,
    "Project Manager": false,
  },
  "documents.resolve": {
    Admin: false,
    "Knowledge Steward": true,
    Engineer: false,
    "Knowledge Reviewer": false,
    "Project Manager": false,
  },
  "documents.withdraw": {
    Admin: false,
    "Knowledge Steward": true,
    Engineer: false,
    "Knowledge Reviewer": false,
    "Project Manager": false,
  },
  "audit.view": {
    Admin: false,
    "Knowledge Steward": true,
    Engineer: false,
    "Knowledge Reviewer": false,
    "Project Manager": false,
  },
};

export default function Permission() {
  const [permissions, setPermissions] =
    useState<PermissionMatrix>(initialPermissions);
  const [savedPermissions, setSavedPermissions] =
    useState<PermissionMatrix>(initialPermissions);
  const [saveMessage, setSaveMessage] = useState("");

  const togglePermission = (
    permission: PermissionKey,
    role: Role,
    checked: boolean,
  ) => {
    setPermissions((current) => ({
      ...current,
      [permission]: {
        ...current[permission],
        [role]: checked,
      },
    }));
    setSaveMessage("");
  };

  const saveChanges = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavedPermissions(permissions);
    setSaveMessage("Changes saved for this session only.");
  };

  const cancelChanges = () => {
    setPermissions(savedPermissions);
    setSaveMessage("");
  };

  return (
    <WorkspaceLayout
      section="Administration"
      page="Access"
      title="Role permissions"
      description="Choose what each role can do. Users receive these through their assigned role."
    >
        <div
          className="mb-[15px] rounded-md bg-[#fff1dc] px-[15px] py-[13px] text-xs leading-[1.5] text-[#435450]"
          role="note"
        >
          Permissions alone do not open project documents. Project membership
          and client authorisation are still checked.
        </div>

        <form onSubmit={saveChanges}>
          <div className="overflow-x-auto rounded-md border border-[#dfe1d5] bg-[#fffefa]">
            <Table className="w-full min-w-[730px] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="h-[50px] w-[27%] border-b border-[#e1e2d9] bg-[#e8ecdf] pl-[17px] text-left text-[10px] font-bold text-[#344b49]"
                    scope="col"
                  >
                    Permission
                  </TableHead>
                  {roles.map((role) => (
                    <TableHead
                      className="h-[50px] border-b border-[#e1e2d9] bg-[#e8ecdf] px-[9px] text-center text-[10px] font-bold text-[#344b49]"
                      scope="col"
                      key={role}
                    >
                      {role}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {permissionRows.map((permission) => (
                  <TableRow
                    className="last:[&>th]:border-b-0 last:[&>td]:border-b-0"
                    key={permission.key}
                  >
                    <TableHead
                      className="h-[50px] border-b border-[#e1e2d9] py-[6px] pl-[17px] pr-3 text-left"
                      scope="row"
                    >
                      <span className="block text-xs font-bold leading-[1.3] text-[#2b4444]">
                        {permission.label}
                      </span>
                      <small className="mt-[3px] block text-[9px] font-normal text-[#71817a]">
                        {permission.key}
                      </small>
                    </TableHead>
                    {roles.map((role) => (
                      <TableCell
                        className="h-[50px] border-b border-[#e1e2d9] text-center"
                        key={role}
                      >
                        <input
                          className="m-0 size-[17px] cursor-pointer accent-[#176052] align-middle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ac6a]"
                          type="checkbox"
                          checked={permissions[permission.key][role]}
                          onChange={(event) =>
                            togglePermission(
                              permission.key,
                              role,
                              event.currentTarget.checked,
                            )
                          }
                          aria-label={`${permission.label} for ${role}`}
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-1 flex min-h-[58px] items-center justify-end gap-[10px] max-[480px]:flex-wrap">
            {saveMessage && (
              <p className="m-0 flex-1 text-[11px] text-[#28675b] max-[480px]:basis-full" role="status">
                {saveMessage}
              </p>
            )}
            <button
              type="button"
              className="min-h-[38px] rounded-[5px] border border-[#d6dbce] bg-[#fffefa] px-[17px] text-[11px] font-semibold text-[#334542] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[rgba(27,102,88,0.3)]"
              onClick={cancelChanges}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[38px] rounded-[5px] border border-[#15594e] bg-[#15594e] px-[17px] text-[11px] font-semibold text-[#fffefa] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[rgba(27,102,88,0.3)]"
            >
              Save changes
            </button>
          </div>
        </form>
    </WorkspaceLayout>
  );
}
