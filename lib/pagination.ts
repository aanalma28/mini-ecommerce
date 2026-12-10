export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 100;

export type PaginationInput = {
  page?: number;
  perPage?: number;
};

export type Pagination = {
  page: number;
  perPage: number;
  from: number;
  to: number;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  perPage: number;
};

function clampInteger(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (value === undefined || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function resolvePagination(input: PaginationInput = {}): Pagination {
  const page = clampInteger(input.page, DEFAULT_PAGE, 1, Number.MAX_SAFE_INTEGER);
  const perPage = clampInteger(input.perPage, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  const from = (page - 1) * perPage;

  return {
    page,
    perPage,
    from,
    to: from + perPage - 1,
  };
}
