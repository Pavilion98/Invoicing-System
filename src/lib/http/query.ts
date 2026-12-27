import { BadRequestError, UnprocessableError } from "@/types/errors";

export function parsePageParams(url: URL) {
  const pageRaw = url.searchParams.get("page");
  const pageSizeRaw = url.searchParams.get("pageSize");
  const page = pageRaw === null ? 1 : Number(pageRaw);
  const pageSize = pageSizeRaw === null ? 25 : Number(pageSizeRaw);

  if (
    (pageRaw !== null && (!Number.isInteger(page) || page < 1)) ||
    (pageSizeRaw !== null &&
      (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100))
  ) {
    throw new BadRequestError("Invalid pagination query", "BAD_REQUEST", [
      { field: "page", issue: "page and pageSize must be valid integers" },
    ]);
  }

  return { page, pageSize };
}

export function parseOptionalBoolean(url: URL, name: string, fallback: boolean) {
  const raw = url.searchParams.get(name);
  if (raw === null) {
    return fallback;
  }
  if (raw === "true") {
    return true;
  }
  if (raw === "false") {
    return false;
  }
  throw new BadRequestError(`Invalid ${name} query`, "BAD_REQUEST", [
    { field: name, issue: `${name} must be true or false` },
  ]);
}

export function paginationMeta(page: number, pageSize: number, total: number) {
  return { page, pageSize, total };
}

export { UnprocessableError };
