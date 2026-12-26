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
import "./permission.css";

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
        <div className="permission-notice" role="note">
          Permissions alone do not open project documents. Project membership
          and client authorisation are still checked.
        </div>

        <form onSubmit={saveChanges}>
          <div className="permission-table-scroll">
            <Table className="permission-matrix">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Permission</TableHead>
                  {roles.map((role) => (
                    <TableHead scope="col" key={role}>{role}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {permissionRows.map((permission) => (
                  <TableRow key={permission.key}>
                    <TableHead scope="row">
                      <span>{permission.label}</span>
                      <small>{permission.key}</small>
                    </TableHead>
                    {roles.map((role) => (
                      <TableCell key={role}>
                        <input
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

          <div className="permission-actions">
            {saveMessage && (
              <p className="permission-save-message" role="status">
                {saveMessage}
              </p>
            )}
            <button type="button" className="permission-cancel" onClick={cancelChanges}>
              Cancel
            </button>
            <button type="submit" className="permission-save">
              Save changes
            </button>
          </div>
        </form>
    </WorkspaceLayout>
  );
}
