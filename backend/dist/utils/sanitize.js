"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeObject = exports.sanitizeInput = void 0;
const xss_1 = require("xss");
const xssFilter = new xss_1.FilterXSS({
    whiteList: {}, // Strip all HTML tags entirely for plain fields
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
});
const sanitizeInput = (input) => {
    if (typeof input !== 'string')
        return input;
    return xssFilter.process(input).trim();
};
exports.sanitizeInput = sanitizeInput;
const sanitizeObject = (obj) => {
    const result = { ...obj };
    for (const key in result) {
        if (typeof result[key] === 'string') {
            result[key] = (0, exports.sanitizeInput)(result[key]);
        }
        else if (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
            result[key] = (0, exports.sanitizeObject)(result[key]);
        }
    }
    return result;
};
exports.sanitizeObject = sanitizeObject;
//# sourceMappingURL=sanitize.js.map