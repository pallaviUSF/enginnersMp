const nodemailer = require('nodemailer');

const verificationMessages = {
    client: {
        accountLabel: 'Vendor / Contractor',
        description: 'Post engineering projects, buy scoped services, and hire firms and teams.',
    },
    engineer: {
        accountLabel: 'Engineer',
        description: 'Build your professional profile, list services, and propose on engineering projects.',
    },
    firm: {
        accountLabel: 'Company',
        description: 'Create your company profile, build a team roster, and take part in enterprise procurement.',
    },
};

async function sendVerificationEmail(to, verificationLink, accountType = 'client') {
    const message = verificationMessages[accountType] || verificationMessages.client;
    const actionLabel = 'Verify email and activate account';
    await sendMail({
        to,
        subject: `Activate your Engineers ${message.accountLabel} account`,
        text: `You selected an Engineers ${message.accountLabel} account. ${message.description}\n\n${actionLabel}: ${verificationLink}\n\nThis link expires in 24 hours. If you did not create this account, you can ignore this email.`,
        html: renderBrandedEmail({
            eyebrow: 'ACCOUNT ACTIVATION',
            title: 'Verify your email address',
            description: `You selected the ${message.accountLabel} account. ${message.description} Verify your email to activate your account.`,
            actionLabel,
            actionUrl: verificationLink,
            expiration: 'This secure activation button expires in 24 hours.',
            note: 'If you did not create this account, you can safely ignore this email.',
        }),
    });
}

async function sendPasswordResetEmail(to, resetLink) {
    const actionLabel = 'Reset my password';
    await sendMail({
        to,
        subject: 'Reset your Engineers password',
        text: `A password reset was requested for your Engineers account.\n\n${actionLabel}: ${resetLink}\n\nThis link expires in one hour. If you did not request a reset, you can ignore this email.`,
        html: renderBrandedEmail({
            eyebrow: 'ACCOUNT SECURITY',
            title: 'Reset your password',
            description: 'A password reset was requested for your Engineers account. Use the secure button below to choose a new password.',
            actionLabel,
            actionUrl: resetLink,
            expiration: 'This secure password-reset button expires in one hour.',
            note: 'If you did not request a password reset, you can safely ignore this email.',
        }),
    });
}

async function sendEngineerProfileSubmittedEmail(to, fullName) {
    const reviewUrl = createFrontendUrl('admin/engineer-profiles');
    const safeName = String(fullName || 'An engineer');
    await sendMail({
        to,
        subject: 'Engineer profile awaiting review',
        text: `${safeName} submitted an engineer profile for review.\n\nReview profile: ${reviewUrl}`,
        html: renderBrandedEmail({
            eyebrow: 'ENGINEER PROFILE REVIEW',
            title: 'Engineer profile awaiting review',
            description: `${safeName} submitted an engineer profile for admin verification.`,
            actionLabel: 'Review engineer profile',
            actionUrl: reviewUrl,
            expiration: 'Sign in with an administrator account to review the profile.',
            note: 'This profile will not be published until it is approved.',
        }),
    });
}

async function sendEngineerProfileReviewEmail(to, fullName, reviewStatus, reviewNote = '', slug = '') {
    const approved = reviewStatus === 'approved';
    const profileUrl = createFrontendUrl(approved && slug
        ? `engineers/${encodeURIComponent(slug)}`
        : 'profile');
    const name = String(fullName || 'Engineer');
    const feedback = String(reviewNote || '').trim();
    const statusMessage = approved
        ? 'Your engineer profile has been verified and is now published.'
        : 'Your engineer profile needs changes before it can be published.';
    const note = feedback
        ? `Administrator feedback: ${feedback}`
        : approved
            ? 'Your profile is now visible to clients in the marketplace.'
            : 'Update your profile and submit it for review again.';

    await sendMail({
        to,
        subject: approved ? 'Your engineer profile is verified' : 'Update requested for your engineer profile',
        text: `Hello ${name},\n\n${statusMessage}\n\n${note}\n\n${approved ? 'View your public profile' : 'Update your profile'}: ${profileUrl}`,
        html: renderBrandedEmail({
            eyebrow: approved ? 'PROFILE VERIFIED' : 'PROFILE REVIEW UPDATE',
            title: approved ? 'Your profile is verified' : 'Changes requested',
            description: statusMessage,
            actionLabel: approved ? 'View public profile' : 'Update your profile',
            actionUrl: profileUrl,
            expiration: approved
                ? 'Your profile is now available to clients.'
                : 'After making the requested changes, submit your profile for review again.',
            note,
        }),
    });
}

function renderBrandedEmail({ eyebrow, title, description, actionLabel, actionUrl, expiration, note }) {
    const safeLogoUrl = escapeHtml(getBrandLogoUrl());
    const safeActionUrl = escapeHtml(actionUrl);
    const safeEyebrow = escapeHtml(eyebrow);
    const safeTitle = escapeHtml(title);
    const safeDescription = escapeHtml(description);
    const safeActionLabel = escapeHtml(actionLabel);
    const safeExpiration = escapeHtml(expiration);
    const safeNote = escapeHtml(note);
    const year = new Date().getFullYear();

    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#eff4fc;font-family:Arial,Helvetica,sans-serif;color:#0b3161;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eff4fc;">
      <tr>
        <td align="center" style="padding:32px 12px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #dce4ef;border-radius:10px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:26px 28px;background-color:#ffffff;border-bottom:4px solid #c11232;">
                <img src="${safeLogoUrl}" width="250" alt="Engineers - Advanced &amp; Futuristic Engineering" style="display:block;width:250px;max-width:100%;height:auto;border:0;">
              </td>
            </tr>
            <tr>
              <td style="padding:34px 38px 28px;">
                <p style="margin:0 0 10px;color:#c11232;font-size:12px;font-weight:700;letter-spacing:1.4px;">${safeEyebrow}</p>
                <h1 style="margin:0 0 18px;color:#c11232;font-size:26px;line-height:1.25;">${safeTitle}</h1>
                <p style="margin:0;color:#0b3161;font-size:15px;line-height:1.7;">${safeDescription}</p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 22px;">
                  <tr>
                    <td align="center" bgcolor="#c11232" style="border-radius:6px;background-color:#c11232;">
                      <a href="${safeActionUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 24px;border:1px solid #c11232;border-radius:6px;color:#ffffff;font-size:15px;font-weight:700;line-height:1.2;text-decoration:none;">${safeActionLabel}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 16px;color:#0b3161;font-size:13px;line-height:1.6;">${safeExpiration}</p>
                <p style="margin:0;color:#0b3161;font-size:13px;line-height:1.6;">${safeNote}</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:18px 24px;background-color:#0b3161;color:#ffffff;font-size:12px;line-height:1.6;">
                Engineers Marketplace &bull; Advanced &amp; Futuristic Engineering<br>
                &copy; ${year} Engineers. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function getBrandLogoUrl() {
    return createFrontendUrl('logo-hexagon.png');
}

function createFrontendUrl(path) {
    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
        throw new Error('FRONTEND_URL must be configured to create branded email content');
    }

    let url;
    try {
        url = new URL(frontendUrl);
    } catch {
        throw new Error('FRONTEND_URL must be a valid absolute URL');
    }

    if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('FRONTEND_URL must use HTTP or HTTPS');
    }

    const safePath = String(path).replace(/^\/+/, '');
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/${safePath}`;
    url.search = '';
    url.hash = '';
    return url.toString();
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[character]);
}

async function sendMail(message) {
    const { host, port, user, password, from } = getSmtpConfig();

    const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass: password },
    });

    await transporter.sendMail({ from, ...message });
}

function getSmtpConfig() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    const from = process.env.SMTP_FROM;

    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) {
        throw new Error('SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM must be configured');
    }
    return { host, port, user, password, from };
}

function validateSmtpConfig() {
    getSmtpConfig();
}

module.exports = {
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendEngineerProfileSubmittedEmail,
    sendEngineerProfileReviewEmail,
    createFrontendUrl,
    validateSmtpConfig,
};
