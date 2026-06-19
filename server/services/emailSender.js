import { Resend } from 'resend'

/**
 * Send email via Resend API
 */
export async function sendEmail({ to, subject, body, companyName, cfg }) {
  const resend = new Resend(cfg.resendKey)

  // Convert plain text to simple HTML with ZYANIX branding
  const htmlBody = plainTextToHTML(body, companyName)

  const result = await resend.emails.send({
    from: `${cfg.fromName} <${cfg.fromEmail}>`,
    to: [to],
    subject,
    text: body,  // Plain text version
    html: htmlBody,  // Branded HTML version
    headers: {
      'X-Entity-Ref-ID': `zyanix-${Date.now()}`,
    },
  })

  if (result.error) {
    throw new Error(result.error.message || 'Resend API error')
  }

  return result.data
}

/**
 * Convert plain text email body to branded HTML
 */
function plainTextToHTML(text, companyName) {
  const paragraphs = text
    .split('\n\n')
    .filter(p => p.trim())
    .map(p => `<p style="margin: 0 0 16px 0; color: #374151; line-height: 1.7;">${p.replace(/\n/g, '<br/>')}</p>`)
    .join('')

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
</head>
<body style="margin: 0; padding: 0; background-color: #f9fafb; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background: #f9fafb; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #7C3AED 0%, #2563EB 60%, #06B6D4 100%); padding: 28px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <span style="font-size: 22px; font-weight: 900; color: #ffffff; letter-spacing: 3px; text-transform: uppercase;">ZYANIX</span>
                    <br/>
                    <span style="font-size: 11px; color: rgba(255,255,255,0.7); letter-spacing: 2px; text-transform: uppercase;">Technology Solutions</span>
                  </td>
                  <td align="right">
                    <span style="font-size: 11px; color: rgba(255,255,255,0.8);">zyanix.shop</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 36px 40px;">
              <div style="font-size: 15px;">
                ${paragraphs}
              </div>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 0 40px;">
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 0;"/>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 40px; background: #f8f9fa;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <p style="margin: 0 0 4px 0; font-size: 13px; font-weight: 700; color: #111827;">ZYANIX Technology Solutions</p>
                    <p style="margin: 0 0 2px 0; font-size: 12px; color: #6b7280;">support@zyanix.shop</p>
                    <p style="margin: 0 0 2px 0; font-size: 12px; color: #6b7280;">+91 9193706066</p>
                    <p style="margin: 0; font-size: 12px;">
                      <a href="https://zyanix.shop" style="color: #7C3AED; text-decoration: none;">zyanix.shop</a>
                    </p>
                  </td>
                  <td align="right" valign="top">
                    <div style="display: inline-flex; gap: 4px;">
                      <span style="font-size: 10px; color: #9CA3AF; background: #f3f4f6; padding: 3px 8px; border-radius: 20px; border: 1px solid #e5e7eb;">Web</span>
                      <span style="font-size: 10px; color: #9CA3AF; background: #f3f4f6; padding: 3px 8px; border-radius: 20px; border: 1px solid #e5e7eb;">AI</span>
                      <span style="font-size: 10px; color: #9CA3AF; background: #f3f4f6; padding: 3px 8px; border-radius: 20px; border: 1px solid #e5e7eb;">Cloud</span>
                      <span style="font-size: 10px; color: #9CA3AF; background: #f3f4f6; padding: 3px 8px; border-radius: 20px; border: 1px solid #e5e7eb;">Security</span>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Bottom bar -->
          <tr>
            <td style="background: linear-gradient(135deg, #7C3AED, #06B6D4); height: 4px;"></td>
          </tr>

        </table>

        <!-- Unsubscribe note -->
        <p style="margin: 16px 0 0 0; font-size: 11px; color: #9CA3AF; text-align: center;">
          You're receiving this because your company matches our service offerings.<br/>
          Reply to this email to opt out of future communications.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`
}
