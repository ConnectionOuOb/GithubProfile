export const MAX_REPO_PAGES = 20;

export function assertPageBudget(page: number, hasNextPage: boolean): void {
  if (page + 1 >= MAX_REPO_PAGES && hasNextPage) {
    throw new Error(
      `Repository pagination exceeded ${MAX_REPO_PAGES} pages; refusing to under-count.`,
    );
  }
}
