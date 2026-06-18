import { FilterXSS } from 'xss';

const xssFilter = new FilterXSS({
  whiteList: {}, // Strip all HTML tags entirely for plain fields
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style'],
});

export const sanitizeInput = (input: string): string => {
  if (typeof input !== 'string') return input;
  return xssFilter.process(input).trim();
};

export const sanitizeObject = <T extends Record<string, any>>(obj: T): T => {
  const result = { ...obj };
  for (const key in result) {
    if (typeof result[key] === 'string') {
      result[key] = sanitizeInput(result[key]) as any;
    } else if (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
      result[key] = sanitizeObject(result[key]);
    }
  }
  return result;
};
