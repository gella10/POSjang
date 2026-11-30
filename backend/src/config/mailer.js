import nodemailer from "nodemailer";

export const isMailerConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.MAIL_FROM &&
    process.env.FRONTEND_URL
  );
};

export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  if (!isMailerConfigured()) {
    throw new Error("Password reset email service is not configured.");
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === "true" || port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Reset your Pojangmacha POS password",
    text: [
      "We received a request to reset your Pojangmacha POS password.",
      "",
      "Use the link below within 30 minutes:",
      resetUrl,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Password reset request</h2>
        <p>We received a request to reset your Pojangmacha POS password.</p>
        <p>This link expires in <strong>30 minutes</strong>.</p>
        <p>
          <a href="${resetUrl}"
             style="display:inline-block;padding:12px 20px;background:#222;color:#fff;text-decoration:none;border-radius:6px;">
            Reset my password
          </a>
        </p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `,
  });
};
