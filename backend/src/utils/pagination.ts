export interface PaginatedResult<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const getPaginationParams = (query: any) => {
  const page = Math.max(1, parseInt(query.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query.limit as string, 10) || 10));
  const offset = (page - 1) * limit;
  const search = (query.search as string) || '';
  const sortBy = (query.sortBy as string) || 'created_at';
  const sortOrder = (query.sortOrder as string) === 'asc' ? 'ASC' : 'DESC';

  return { page, limit, offset, search, sortBy, sortOrder };
};
