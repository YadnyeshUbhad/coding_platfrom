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
export declare const getPaginationParams: (query: any) => {
    page: number;
    limit: number;
    offset: number;
    search: string;
    sortBy: string;
    sortOrder: string;
};
//# sourceMappingURL=pagination.d.ts.map