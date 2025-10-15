import { Resend } from 'resend'

let resendInstance = null

/**
 * Get or create Resend instance
 * @param {string} apiKey - Resend API key
 * @returns {Resend} Resend instance
 */
function getResendInstance(apiKey) {
  if (!resendInstance && apiKey) {
    resendInstance = new Resend(apiKey)
  }
  return resendInstance
}

/**
 * Send verification email
 * @param {Object} params
 * @param {string} params.to - Recipient email
 * @param {string} params.token - Verification token
 * @param {string} params.name - User name
 * @param {string} params.frontOrigin - Frontend URL
 * @param {string} params.resendApiKey - Resend API key
 * @param {string} params.fromEmail - From email address
 * @returns {Promise<Object>} Email send result
 */
export async function sendVerificationEmail({ to, token, name, frontOrigin, resendApiKey, fromEmail }) {
  if (!resendApiKey) {
    console.warn('[Email] Resend API key not configured. Email not sent.')
    console.log(`[Email] DEV MODE - Verification link: ${frontOrigin}/verificar?token=${token}`)
    return { success: false, devMode: true, devToken: token }
  }

  const resend = getResendInstance(resendApiKey)
  const verificationUrl = `${frontOrigin}/verificar?token=${token}`

  try {
    const result = await resend.emails.send({
      from: fromEmail || 'REHAB <noreply@rehab.pt>',
      to: [to],
      subject: 'Verifica o teu email - REHAB',
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verifica o teu email</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0f172a; color: #e2e8f0;">
  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #0f172a;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(90deg, #06b6d4 0%, #d946ef 100%); padding: 2px;">
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="background-color: #1e293b; padding: 32px; text-align: center;">
                    <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #f1f5f9; letter-spacing: -0.5px;">
                      🏗️ REHAB
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 32px;">
              <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #f1f5f9;">
                Olá ${name || 'investidor'}! 👋
              </h2>
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #cbd5e1;">
                Obrigado por te juntares à REHAB! Para começar a usar as ferramentas de análise de investimento imobiliário, precisas de verificar o teu email.
              </p>
              <p style="margin: 0 0 32px 0; font-size: 16px; line-height: 1.6; color: #cbd5e1;">
                Clica no botão abaixo para ativar a tua conta:
              </p>

              <!-- Button -->
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 0 0 32px 0;">
                    <a href="${verificationUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(90deg, #06b6d4 0%, #d946ef 100%); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);">
                      Verificar Email
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #94a3b8;">
                Ou copia e cola este link no teu browser:
              </p>
              <p style="margin: 0 0 32px 0; padding: 16px; background-color: #1e293b; border: 1px solid #334155; border-radius: 8px; font-size: 13px; color: #64748b; word-break: break-all; font-family: monospace;">
                ${verificationUrl}
              </p>

              <div style="padding: 16px; background-color: rgba(6, 182, 212, 0.1); border-left: 3px solid #06b6d4; border-radius: 8px; margin: 0 0 24px 0;">
                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                  ⏰ Este link é válido por <strong>24 horas</strong>.
                </p>
              </div>

              <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #94a3b8;">
                Se não criaste uma conta na REHAB, ignora este email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 32px; background-color: #0f172a; border-top: 1px solid #334155;">
              <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.6; color: #64748b; text-align: center;">
                © ${new Date().getFullYear()} REHAB. Todos os direitos reservados.
              </p>
              <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #475569; text-align: center;">
                Ferramentas de análise para investidores imobiliários
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `
    })

    console.log(`[Email] Verification email sent to ${to}`)
    return { success: true, emailId: result.id }
  } catch (error) {
    console.error('[Email] Failed to send verification email:', error)

    // Fallback to dev mode on error
    console.log(`[Email] FALLBACK - Verification link: ${frontOrigin}/verificar?token=${token}`)
    return { success: false, error: error.message, devToken: token }
  }
}

/**
 * Send password reset email
 * @param {Object} params
 * @param {string} params.to - Recipient email
 * @param {string} params.token - Reset token
 * @param {string} params.name - User name
 * @param {string} params.frontOrigin - Frontend URL
 * @param {string} params.resendApiKey - Resend API key
 * @param {string} params.fromEmail - From email address
 * @returns {Promise<Object>} Email send result
 */
export async function sendPasswordResetEmail({ to, token, name, frontOrigin, resendApiKey, fromEmail }) {
  if (!resendApiKey) {
    console.warn('[Email] Resend API key not configured. Email not sent.')
    console.log(`[Email] DEV MODE - Reset link: ${frontOrigin}/recuperar?token=${token}`)
    return { success: false, devMode: true, devToken: token }
  }

  const resend = getResendInstance(resendApiKey)
  const resetUrl = `${frontOrigin}/recuperar?token=${token}`

  try {
    const result = await resend.emails.send({
      from: fromEmail || 'REHAB <noreply@rehab.pt>',
      to: [to],
      subject: 'Recupera a tua password - REHAB',
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Recupera a tua password</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0f172a; color: #e2e8f0;">
  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #0f172a;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">

          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(90deg, #f59e0b 0%, #ef4444 100%); padding: 2px;">
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="background-color: #1e293b; padding: 32px; text-align: center;">
                    <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #f1f5f9; letter-spacing: -0.5px;">
                      🔐 REHAB
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 32px;">
              <h2 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 700; color: #f1f5f9;">
                Recuperação de Password
              </h2>
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #cbd5e1;">
                Olá ${name || 'investidor'},
              </p>
              <p style="margin: 0 0 24px 0; font-size: 16px; line-height: 1.6; color: #cbd5e1;">
                Recebemos um pedido para recuperar a password da tua conta REHAB. Clica no botão abaixo para criar uma nova password:
              </p>

              <!-- Button -->
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 0 0 32px 0;">
                    <a href="${resetUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(90deg, #f59e0b 0%, #ef4444 100%); color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);">
                      Recuperar Password
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #94a3b8;">
                Ou copia e cola este link no teu browser:
              </p>
              <p style="margin: 0 0 32px 0; padding: 16px; background-color: #1e293b; border: 1px solid #334155; border-radius: 8px; font-size: 13px; color: #64748b; word-break: break-all; font-family: monospace;">
                ${resetUrl}
              </p>

              <div style="padding: 16px; background-color: rgba(239, 68, 68, 0.1); border-left: 3px solid #ef4444; border-radius: 8px; margin: 0 0 24px 0;">
                <p style="margin: 0 0 8px 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                  ⏰ Este link é válido por <strong>1 hora</strong>.
                </p>
                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                  🔒 Se não pediste para recuperar a password, ignora este email.
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 32px; background-color: #0f172a; border-top: 1px solid #334155;">
              <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.6; color: #64748b; text-align: center;">
                © ${new Date().getFullYear()} REHAB. Todos os direitos reservados.
              </p>
              <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #475569; text-align: center;">
                Ferramentas de análise para investidores imobiliários
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `
    })

    console.log(`[Email] Password reset email sent to ${to}`)
    return { success: true, emailId: result.id }
  } catch (error) {
    console.error('[Email] Failed to send password reset email:', error)

    // Fallback to dev mode on error
    console.log(`[Email] FALLBACK - Reset link: ${frontOrigin}/recuperar?token=${token}`)
    return { success: false, error: error.message, devToken: token }
  }
}
