import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../../components/ui/pagination";
import WorkspaceLayout from "../dashboard/WorkspaceLayout";
import "./users.css";
import { useGet } from "@hooks/useGet";
import { getPaginationItems, type UsersResponse } from "@/utis/pagination";
import { usePost } from "@hooks/usePost";
import { isAxiosError } from "axios";

type AssignRoleRequest = {
  userId: number;
  role: string | null;
};

type AssignRoleResponse = {
  message: string;
  role: string | null;
};

function getRoleSaveErrorMessage(error: unknown): string {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }

  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export default function Users() {
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, isError, error } =
    useGet<UsersResponse>(`/api/v1/users?page=${page}`);
  const [savedRoles, setSavedRoles] = useState<Record<number, string>>({});
  const [draftRoles, setDraftRoles] = useState<Record<number, string>>({});
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [savingUserIds, setSavingUserIds] = useState<number[]>([]);
  const assignRole = usePost<AssignRoleRequest, AssignRoleResponse>(
    ({ userId }) => `/api/v1/users/${userId}/roles`,
  );

  const pagination = data?.users;
  const users = pagination?.data ?? [];
  const roles = ["No role", ...(data?.roles ?? [])];
  const paginationItems = pagination
    ? getPaginationItems(page, pagination.last_page)
    : [];

  const updateDraftRole = (userId: number, role: string) => {
    setDraftRoles((current) => ({ ...current, [userId]: role }));
    setSaveMessage("");
    setSaveError(false);
  };

  const saveRole = async (userId: number) => {
    if (savingUserIds.includes(userId)) return;

    const role = draftRoles[userId] ?? savedRoles[userId] ?? "No role";
    setSaveMessage("");
    setSaveError(false);
    setSavingUserIds((current) => [...current, userId]);

    try {
      const response = await assignRole.mutateAsync({
        userId,
        role: role === "No role" ? null : role,
      });
      setSavedRoles((current) => ({ ...current, [userId]: role }));
      setSaveMessage(response.message);
    } catch (error) {
      setSaveMessage(`Could not save role: ${getRoleSaveErrorMessage(error)}`);
      setSaveError(true);
    } finally {
      setSavingUserIds((current) => current.filter((id) => id !== userId));
    }
  };

  return (
    <WorkspaceLayout
      section="Administration"
      page="Access"
      title="Users"
      description="Assign one role to each account. New accounts start with no role."
    >
      <div className="users-role-notice">
        A role does not grant project access. Add the user to a project separately.
      </div>

      <div className="users-role-table-scroll" aria-busy={isFetching}>
        {isFetching && data && (
          <span className="visually-hidden" role="status">
            Loading users page {page}
          </span>
        )}
        <Table className="users-role-table">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Name</TableHead>
              <TableHead scope="col">Email</TableHead>
              <TableHead scope="col">Role</TableHead>
              <TableHead scope="col">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={4}>Loading users...</TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={4} role="alert">
                  Could not load users: {error.message}
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>No users found.</TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableHead scope="row">{user.name}</TableHead>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <label className="users-role-select-label">
                      <span className="visually-hidden">Role for {user.name}</span>
                      <select
                        value={
                          draftRoles[user.id] ??
                          savedRoles[user.id] ??
                          user.roles?.[0]?.name ??
                          "No role"
                        }
                        onChange={(event) =>
                          updateDraftRole(user.id, event.currentTarget.value)
                        }
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </label>
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const isSaving = savingUserIds.includes(user.id);
                      return (
                    <button
                      className="users-role-save"
                      type="button"
                      disabled={isSaving}
                      onClick={() => saveRole(user.id)}
                    >
                      {isSaving ? "Saving..." : "Save"}
                    </button>
                      );
                    })()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {saveMessage && (
        <p
          className="users-role-save-message"
          role={saveError ? "alert" : "status"}
        >
          {saveMessage}
        </p>
      )}
      {pagination && pagination.last_page > 1 && (
        <div className="users-pagination-footer">
          <p className="users-pagination-summary" role="status">
            {isFetching
              ? `Updating users page ${page}...`
              : `Showing ${pagination.from ?? 0}-${pagination.to ?? 0} of ${pagination.total} users`}
          </p>
          <Pagination className="users-pagination-nav">
            <PaginationContent className="users-pagination-controls">
              <PaginationItem>
                <PaginationPrevious
                  className="users-pagination-edge"
                  href="#"
                  aria-disabled={page <= 1}
                  tabIndex={page <= 1 ? -1 : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    if (page > 1) {
                      setPage(page - 1);
                    }
                  }}
                />
              </PaginationItem>
              {paginationItems.map((item, index) =>
                item === "ellipsis" ? (
                  <PaginationItem key={`ellipsis-${index}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={item}>
                    <PaginationLink
                      className="users-pagination-page"
                      href="#"
                      size="icon"
                      isActive={item === page}
                      aria-label={`Go to page ${item}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setPage(item);
                      }}
                    >
                      {item}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}
              <PaginationItem>
                <PaginationNext
                  className="users-pagination-edge"
                  href="#"
                  aria-disabled={page >= pagination.last_page}
                  tabIndex={
                    page >= pagination.last_page ? -1 : undefined
                  }
                  onClick={(event) => {
                    event.preventDefault();
                    if (page < pagination.last_page) {
                      setPage(page + 1);
                    }
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </WorkspaceLayout>
  );
}
