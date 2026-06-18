"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapJudgeStatus = exports.submitToJudge0 = void 0;
const axios_1 = __importDefault(require("axios"));
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
const JUDGE0_LANGUAGES = {
    c: 50,
    cpp: 54,
    java: 62,
    python: 71,
    javascript: 63,
};
const submitToJudge0 = async (code, language, stdin, expectedOutput, timeLimitMs, memoryLimitMb) => {
    const languageId = JUDGE0_LANGUAGES[language];
    if (!languageId) {
        throw new Error(`Unsupported language: ${language}`);
    }
    const options = {
        method: 'POST',
        url: `${env_1.env.JUDGE0_API_URL}/submissions`,
        params: { base64_encoded: 'false', wait: 'true' },
        headers: {
            'content-type': 'application/json',
            'Content-Type': 'application/json',
            ...(env_1.env.JUDGE0_API_KEY ? { 'X-RapidAPI-Key': env_1.env.JUDGE0_API_KEY } : {}),
            ...(env_1.env.JUDGE0_API_KEY ? { 'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com' } : {}),
        },
        data: {
            source_code: code,
            language_id: languageId,
            stdin: stdin,
            expected_output: expectedOutput,
            cpu_time_limit: (timeLimitMs / 1000).toString(),
            memory_limit: (memoryLimitMb * 1024).toString(),
        },
    };
    try {
        const response = await axios_1.default.request(options);
        return response.data;
    }
    catch (error) {
        logger_1.logger.error('Judge0 connection error:', error);
        throw new Error('Code execution engine is temporarily unavailable');
    }
};
exports.submitToJudge0 = submitToJudge0;
const mapJudgeStatus = (statusId) => {
    switch (statusId) {
        case 3: return 'accepted';
        case 4: return 'wrong_answer';
        case 5: return 'time_limit_exceeded';
        case 6: return 'compilation_error';
        case 7:
        case 8:
        case 9:
        case 10:
        case 11:
        case 12: return 'runtime_error';
        default: return 'runtime_error';
    }
};
exports.mapJudgeStatus = mapJudgeStatus;
//# sourceMappingURL=judge0.service.js.map