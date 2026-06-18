import { Pool, QueryResult } from 'pg';
declare const pool: Pool;
export declare const query: (text: string, params?: any[]) => Promise<QueryResult & {
    rowCount: number;
}>;
export declare const testConnection: () => Promise<boolean>;
export default pool;
//# sourceMappingURL=pool.d.ts.map