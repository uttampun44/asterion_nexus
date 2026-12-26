export type UserAccount = {
  id: number;
  name: string;
  email: string;
  roles: { id: number; name: string }[];
};

export type PaginatedUsers = {
  current_page: number;
  data: UserAccount[];
  from: number | null;
  last_page: number;
  to: number | null;
  total: number;
};

export type UsersResponse = {
  users: PaginatedUsers;
  roles: string[];
};

export function getPaginationItems(
  currentPage: number,
  lastPage: number,
): Array<number | "ellipsis"> {
  const pages = [
    ...new Set([1, currentPage - 1, currentPage, currentPage + 1, lastPage]),
  ]
    .filter((page) => page >= 1 && page <= lastPage)
    .sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];

  pages.forEach((page, index) => {
    const previousPage = pages[index - 1];
    if (previousPage !== undefined && page - previousPage > 1) {
      items.push("ellipsis");
    }
    items.push(page);
  });

  return items;
}