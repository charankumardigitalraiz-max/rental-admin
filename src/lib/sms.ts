export interface SmsConfigOptions {
  smsUsername?: string;
  smsApiKey?: string;
  smsSenderId?: string;
  smsTemplateId?: string;
}

/**
 * Sends an OTP SMS via smslogin.co v3 API.
 */
export async function sendOtpSms(
  phone: string,
  otp: string,
  config?: SmsConfigOptions
): Promise<void> {
  const mobile = String(phone).replace(/\D/g, "").slice(-10);
  if (!mobile) return;

  const message = `Your OTP for DRIVONIX app verification is ${otp}. Please do not share this OTP with anyone. For more information, visit DRIVONIX`;

  const params = new URLSearchParams({
    username: config?.smsUsername || process.env.SMS_USERNAME || "DRIVONIX",
    apikey: config?.smsApiKey || process.env.SMS_API_KEY || "a367d2ed8da1cd7b054e",
    mobile,
    senderid: config?.smsSenderId || process.env.SMS_SENDER_ID || "DRIVNX",
    message,
    templateid: config?.smsTemplateId || process.env.SMS_TEMPLATE_ID || "1777179863227996046",
  });

  const url = `https://smslogin.co/v3/api.php?${params.toString()}`;
  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.warn(`[SMS] Failed to send OTP to ${mobile}: ${res.status} ${text}`);
  }
}
