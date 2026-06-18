export interface Judge0SubmissionResult {
    stdout: string | null;
    stderr: string | null;
    compile_output: string | null;
    message: string | null;
    time: string | null;
    memory: number | null;
    status: {
        id: number;
        description: string;
    };
}
export declare const submitToJudge0: (code: string, language: string, stdin: string, expectedOutput: string, timeLimitMs: number, memoryLimitMb: number) => Promise<Judge0SubmissionResult>;
export declare const mapJudgeStatus: (statusId: number) => string;
//# sourceMappingURL=judge0.service.d.ts.map