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
      <div className="mb-[15px] rounded-md bg-[#fff1dc] px-[15px] py-[13px] text-xs leading-[1.5] text-[#435450]">
        A role does not grant project access. Add the user to a project separately.
      </div>

      <div
        className="relative overflow-x-auto rounded-md border border-[#dfe1d5] bg-[#fffefa]"
        aria-busy={isFetching}
      >
        {isFetching && data && (
          <>
            <span
              className="absolute inset-x-0 top-0 z-10 h-[3px] animate-pulse rounded-full bg-gradient-to-r from-[#15594e] to-[#83b49b]"
              aria-hidden="true"
            />
            <span className="sr-only" role="status">
              Loading users page {page}
            </span>
          </>
        )}
        <Table className="w-full min-w-[650px] table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead
                className="h-[50px] w-[25%] bg-[#e8ecdf] pl-[17px] text-[10px] font-bold text-[#344b49]"
                scope="col"
              >
                Name
              </TableHead>
              <TableHead
                className="h-[50px] w-[29%] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]"
                scope="col"
              >
                Email
              </TableHead>
              <TableHead
                className="h-[50px] w-[31%] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]"
                scope="col"
              >
                Role
              </TableHead>
              <TableHead
                className="h-[50px] w-[15%] bg-[#e8ecdf] text-[10px] font-bold text-[#344b49]"
                scope="col"
              >
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell
                  className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]"
                  colSpan={4}
                >
                  Loading users...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell
                  className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]"
                  colSpan={4}
                  role="alert"
                >
                  Could not load users: {error.message}
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell
                  className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]"
                  colSpan={4}
                >
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const isSaving = savingUserIds.includes(user.id);
                return (
                  <TableRow className="hover:bg-[#f7f8f2]" key={user.id}>
                    <TableHead
                      className="h-[58px] w-[25%] border-b border-[#e1e2d9] pl-[17px] text-xs font-bold text-[#2b4444]"
                      scope="row"
                    >
                      {user.name}
                    </TableHead>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      {user.email}
                    </TableCell>
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      <label className="block">
                        <span className="sr-only">Role for {user.name}</span>
                        <select
                          className="min-h-[38px] w-full rounded-[5px] border border-[#d4dacf] bg-[#fffefa] px-[10px] text-[11px] text-[#263f40] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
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
                    <TableCell className="h-[58px] border-b border-[#e1e2d9] px-3 py-2 text-[11px] text-[#526a63]">
                      <button
                        className="min-h-[38px] rounded-[5px] border border-[#15594e] bg-[#15594e] px-[15px] text-[11px] font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[rgba(27,102,88,0.3)] disabled:cursor-wait disabled:opacity-60"
                        type="button"
                        disabled={isSaving}
                        onClick={() => saveRole(user.id)}
                      >
                        {isSaving ? "Saving..." : "Save"}
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      {saveMessage && (
        <p
          className={`mb-0 mt-3 text-[11px] ${
            saveError ? "text-[#b42318]" : "text-[#28675b]"
          }`}
          role={saveError ? "alert" : "status"}
        >
          {saveMessage}
        </p>
      )}
      {pagination && pagination.last_page > 1 && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-[10px] border border-[#e5e9df] bg-gradient-to-r from-[#fffefa] to-[#f8faf4] px-3 py-[10px] max-[520px]:flex-col max-[520px]:items-start">
          <p
            className="m-0 text-[11px] font-semibold text-[#526a63]"
            role="status"
          >
            {isFetching
              ? `Updating users page ${page}...`
              : `Showing ${pagination.from ?? 0}-${pagination.to ?? 0} of ${pagination.total} users`}
          </p>
          <Pagination className="m-0 w-auto justify-end max-[520px]:w-full max-[520px]:justify-start">
            <PaginationContent className="gap-[3px] rounded-xl border border-[#e1e8df] bg-[#f1f5ee] p-1 shadow-[0_3px_10px_rgba(38,63,54,0.06)]">
              <PaginationItem>
                <PaginationPrevious
                  className="h-[34px] rounded-[9px] border border-transparent text-xs font-semibold text-[#526a63] hover:border-[#c9d9cf] hover:bg-[#e3eee6] hover:text-[#15594e] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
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
                      className={`h-[34px] min-w-[34px] rounded-[9px] border border-transparent text-xs font-semibold text-[#526a63] hover:border-[#c9d9cf] hover:bg-[#e3eee6] hover:text-[#15594e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b] ${
                        item === page
                          ? "!border-[#15594e] !bg-gradient-to-br !from-[#15594e] !to-[#287968] !text-[#fffefa] !shadow-[0_3px_8px_rgba(21,89,78,0.2)]"
                          : ""
                      }`}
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
                  className="h-[34px] rounded-[9px] border border-transparent text-xs font-semibold text-[#526a63] hover:border-[#c9d9cf] hover:bg-[#e3eee6] hover:text-[#15594e] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28675b]"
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
