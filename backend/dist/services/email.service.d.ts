interface EmailRecipient {
    email: string;
    name?: string;
}
export declare const sendEmail: (to: EmailRecipient[], subject: string, htmlContent: string) => Promise<boolean>;
export declare const sendVerificationEmail: (email: string, name: string, token: string) => Promise<boolean>;
export declare const sendPasswordResetEmail: (email: string, name: string, token: string) => Promise<boolean>;
export {};
//# sourceMappingURL=email.service.d.ts.map