"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPaginationParams = void 0;
const getPaginationParams = (query) => {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const search = query.search || '';
    const sortBy = query.sortBy || 'created_at';
    const sortOrder = query.sortOrder === 'asc' ? 'ASC' : 'DESC';
    return { page, limit, offset, search, sortBy, sortOrder };
};
exports.getPaginationParams = getPaginationParams;
//# sourceMappingURL=pagination.js.map