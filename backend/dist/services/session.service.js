"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateJoinCode = void 0;
const crypto_1 = __importDefault(require("crypto"));
const generateJoinCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Readable alphanumeric
    let code = 'CRT-';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(crypto_1.default.randomInt(chars.length));
    }
    return code;
};
exports.generateJoinCode = generateJoinCode;
//# sourceMappingURL=session.service.js.map