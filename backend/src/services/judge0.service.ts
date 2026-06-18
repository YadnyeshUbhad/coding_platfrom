import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const JUDGE0_LANGUAGES: Record<string, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
};

export interface Judge0SubmissionResult {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null; // execution time in seconds
  memory: number | null; // memory in kb
  status: {
    id: number;
    description: string;
  };
}

export const submitToJudge0 = async (
  code: string,
  language: string,
  stdin: string,
  expectedOutput: string,
  timeLimitMs: number,
  memoryLimitMb: number
): Promise<Judge0SubmissionResult> => {
  const languageId = JUDGE0_LANGUAGES[language];
  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const options = {
    method: 'POST',
    url: `${env.JUDGE0_API_URL}/submissions`,
    params: { base64_encoded: 'false', wait: 'true' },
    headers: {
      'content-type': 'application/json',
      'Content-Type': 'application/json',
      ...(env.JUDGE0_API_KEY ? { 'X-RapidAPI-Key': env.JUDGE0_API_KEY } : {}),
      ...(env.JUDGE0_API_KEY ? { 'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com' } : {}),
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
    const response = await axios.request(options);
    return response.data;
  } catch (error) {
    logger.error('Judge0 connection error:', error);
    throw new Error('Code execution engine is temporarily unavailable');
  }
};

export const mapJudgeStatus = (statusId: number): string => {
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
