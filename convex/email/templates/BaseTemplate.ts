import { emailConfig } from '../config';

export const createBaseEmailTemplate = (content: string, preheader?: string) => {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <title>${emailConfig.firm.name}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333333;
      background-color: #f4f4f4;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .email-header {
      background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
      padding: 30px 20px;
      text-align: center;
    }
    .email-logo {
      color: #ffffff;
      font-size: 28px;
      font-weight: bold;
      margin: 0;
    }
    .email-body {
      padding: 40px 30px;
    }
    .email-footer {
      background-color: #f9fafb;
      padding: 30px;
      text-align: center;
      border-top: 1px solid #e5e7eb;
    }
    h1 {
      color: #1e3a8a;
      font-size: 24px;
      margin-bottom: 20px;
    }
    h2 {
      color: #1e3a8a;
      font-size: 20px;
      margin: 25px 0 15px 0;
    }
    p {
      margin-bottom: 15px;
      color: #4b5563;
    }
    .button {
      display: inline-block;
      padding: 14px 28px;
      background-color: #3b82f6;
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      margin: 20px 0;
    }
    .info-box {
      background-color: #eff6ff;
      border-left: 4px solid #3b82f6;
      padding: 20px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .warning-box {
      background-color: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 20px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .detail-label {
      font-weight: 600;
      color: #374151;
    }
    .detail-value {
      color: #6b7280;
    }
    .footer-links {
      margin: 20px 0;
    }
    .footer-links a {
      color: #3b82f6;
      text-decoration: none;
      margin: 0 10px;
    }
    .footer-text {
      color: #6b7280;
      font-size: 14px;
      line-height: 1.5;
    }
    @media only screen and (max-width: 600px) {
      .email-body {
        padding: 30px 20px;
      }
      .detail-row {
        flex-direction: column;
      }
    }
  </style>
</head>
<body>
  ${preheader ? `<div style="display:none;font-size:1px;color:#ffffff;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${preheader}</div>` : ''}
  
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #f4f4f4; padding: 20px 0;">
    <tr>
      <td align="center">
        <div class="email-container">
          <!-- Header -->
          <div class="email-header">
            <h1 class="email-logo">⚖️ ${emailConfig.firm.name}</h1>
          </div>
          
          <!-- Body Content -->
          <div class="email-body">
            ${content}
          </div>
          
          <!-- Footer -->
          <div class="email-footer">
            <p class="footer-text">
              <strong>${emailConfig.firm.name}</strong><br>
              ${emailConfig.firm.address}<br>
              Phone: ${emailConfig.firm.phone}<br>
              Email: ${emailConfig.firm.email}
            </p>
            
            <div class="footer-links">
              <a href="${emailConfig.firm.website}">Visit Our Website</a>
              <a href="${emailConfig.appUrl}/contact">Contact Us</a>
            </div>
            
            <p class="footer-text" style="font-size: 12px; margin-top: 20px;">
              This email contains confidential information intended only for ${emailConfig.firm.name} clients.
              If you received this email in error, please delete it immediately.
            </p>
            
            <p class="footer-text" style="font-size: 12px; color: #9ca3af;">
              © ${new Date().getFullYear()} ${emailConfig.firm.name}. All rights reserved.
            </p>
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};
