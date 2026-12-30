const nodemailer = require('nodemailer');
const logger = require('./logger');

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/**
 * Honest email sender: only dispatches when real SMTP credentials exist.
 * Never fakes external email delivery.
 */
async function sendEmail({ to, subject, text, html }) {
  if (!isSmtpConfigured()) {
    logger.info('Email skipped — SMTP not configured', { to, subject });
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'no-reply@surakshashield.local',
    to,
    subject,
    text,
    html,
  });

  return { sent: true, messageId: info.messageId };
}

module.exports = { isSmtpConfigured, sendEmail };
