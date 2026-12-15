import nodemailer from 'nodemailer';
import connectToDatabase from '@/lib/mongodb';
import EmailSetting from '@/models/emailSetting';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: EmailAttachment[];
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  attachments,
}: SendEmailParams): Promise<boolean> {
  const recipient = to?.trim();
  if (!recipient) return false;

  await connectToDatabase();
  const setting = await EmailSetting.findOne().sort({ updatedAt: -1 }).lean();

  if (!setting || setting.isEnabled === false) {
    console.warn('[Mailer] Email sending is disabled or EmailSetting not found.');
    return false;
  }

  if (!setting.smtpHost || !setting.smtpUser || !setting.smtpPassword) {
    console.warn('[Mailer] Incomplete SMTP credentials in EmailSetting.');
    return false;
  }

  const port = Number(setting.smtpPort) || 587;
  const secure = setting.encryption === 'ssl' || port === 465;

  const transporter = nodemailer.createTransport({
    host: setting.smtpHost,
    port,
    secure,
    auth: {
      user: setting.smtpUser,
      pass: setting.smtpPassword,
    },
    ...(setting.encryption === 'none' ? { ignoreTLS: true } : {}),
  });

  const fromEmail = setting.fromEmail || setting.smtpUser;
  const fromName = setting.fromName || 'DRIVONIX';

  await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: recipient,
    subject,
    html,
    ...(text ? { text } : {}),
    ...(attachments && attachments.length > 0 ? { attachments } : {}),
  });

  return true;
}
