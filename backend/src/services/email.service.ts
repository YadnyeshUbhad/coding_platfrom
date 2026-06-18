import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';

interface EmailRecipient {
  email: string;
  name?: string;
}

export const sendEmail = async (
  to: EmailRecipient[],
  subject: string,
  htmlContent: string
): Promise<boolean> => {
  const apiKey = env.BREVO_API_KEY;

  if (!apiKey) {
    logger.warn('📧 [Brevo Email Service] BREVO_API_KEY is not configured.');
    logger.info(`📧 Send Email Simulation:\nTo: ${JSON.stringify(to)}\nSubject: ${subject}\nContent:\n${htmlContent}`);
    return true;
  }

  try {
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: {
          name: env.BREVO_SENDER_NAME,
          email: env.BREVO_SENDER_EMAIL,
        },
        to,
        subject,
        htmlContent,
      },
      {
        headers: {
          'api-key': apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
      }
    );

    if (response.status === 201 || response.status === 200) {
      logger.info(`📧 Email sent successfully to ${to.map((r) => r.email).join(', ')} via Brevo.`);
      return true;
    }

    logger.error(`📧 Failed to send email via Brevo. Status: ${response.status}. Response: ${JSON.stringify(response.data)}`);
    return false;
  } catch (error: any) {
    const errorMsg = error.response ? JSON.stringify(error.response.data) : error.message;
    logger.error(`📧 Error sending email via Brevo API: ${errorMsg}`);
    return false;
  }
};

export const sendVerificationEmail = async (
  email: string,
  name: string,
  token: string
): Promise<boolean> => {
  const verificationLink = `${env.FRONTEND_URL}/verify-email?token=${token}`;
  const subject = 'Verify Your Email - CRT Platform';
  
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1e8ed; border-radius: 8px; background-color: #ffffff; color: #1c1e21;">
      <h2 style="color: #6366f1; text-align: center; margin-bottom: 20px;">Welcome to CRT Coding Platform!</h2>
      <p>Hello ${name || 'User'},</p>
      <p>Thank you for registering on the CRT Coding Practice Platform. To complete your registration and activate your account, please verify your email address by clicking the button below:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${verificationLink}" style="background-color: #6366f1; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">Verify Email Address</a>
      </div>
      <p style="color: #65676b; font-size: 14px; text-align: center; margin-top: 20px;">
        If the button above does not work, copy and paste this link into your web browser:<br>
        <a href="${verificationLink}" style="color: #6366f1; word-break: break-all;">${verificationLink}</a>
      </p>
      <hr style="border: 0; border-top: 1px solid #e1e8ed; margin: 30px 0;">
      <p style="color: #8a8d91; font-size: 12px; text-align: center;">
        This email was sent from CRT Coding Practice Platform. If you did not create an account, please ignore this email.
      </p>
    </div>
  `;

  return sendEmail([{ email, name }], subject, htmlContent);
};

export const sendPasswordResetEmail = async (
  email: string,
  name: string,
  token: string
): Promise<boolean> => {
  const resetLink = `${env.FRONTEND_URL}/reset-password?token=${token}`;
  const subject = 'Reset Your Password - CRT Platform';
  
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1e8ed; border-radius: 8px; background-color: #ffffff; color: #1c1e21;">
      <h2 style="color: #ef4444; text-align: center; margin-bottom: 20px;">Password Reset Request</h2>
      <p>Hello ${name || 'User'},</p>
      <p>We received a request to reset the password for your CRT Coding Practice Platform account. Click the button below to set a new password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" style="background-color: #ef4444; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #65676b; font-size: 14px; text-align: center; margin-top: 20px;">
        If the button above does not work, copy and paste this link into your web browser:<br>
        <a href="${resetLink}" style="color: #ef4444; word-break: break-all;">${resetLink}</a>
      </p>
      <p style="color: #65676b; font-size: 14px;">Please note that this link is only valid for 1 hour.</p>
      <hr style="border: 0; border-top: 1px solid #e1e8ed; margin: 30px 0;">
      <p style="color: #8a8d91; font-size: 12px; text-align: center;">
        If you did not request a password reset, you can safely ignore this email; your password will remain unchanged.
      </p>
    </div>
  `;

  return sendEmail([{ email, name }], subject, htmlContent);
};
