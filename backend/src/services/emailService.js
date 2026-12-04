const sendOtpEmail = async ({ toEmail, toName, otp, purpose }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@example.com';
  const senderName = process.env.BREVO_SENDER_NAME || 'Auth App';

  const subjectMap = {
    register: 'Verify Your Email - Registration OTP',
    login: 'Your Login OTP Code',
    'reset-password': 'Password Reset OTP Code',
  };

  const subject = subjectMap[purpose] || 'Your Verification OTP';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #111827; margin-bottom: 12px;">${subject}</h2>
      <p style="color: #374151; font-size: 14px;">Hi ${toName || 'User'},</p>
      <p style="color: #374151; font-size: 14px;">Use the following 6-digit OTP to continue. It is valid for <strong>5 minutes</strong>.</p>
      <div style="background: #f3f4f6; padding: 14px; text-align: center; border-radius: 6px; margin: 18px 0;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1d4ed8;">${otp}</span>
      </div>
      <p style="color: #6b7280; font-size: 12px;">If you did not request this, please ignore this email.</p>
    </div>
  `;

  // Fallback for local testing when BREVO_API_KEY is not set
  if (!apiKey) {
    console.log(`[EMAIL FALLBACK] To: ${toEmail} | Purpose: ${purpose} | OTP: ${otp}`);
    return { delivered: true, provider: 'console' };
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: toEmail, name: toName || toEmail }],
      subject,
      htmlContent,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Brevo email failed: ${errorText}`);
  }

  return { delivered: true, provider: 'brevo' };
};

module.exports = {
  sendOtpEmail,
};
