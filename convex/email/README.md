# Email System - Gmail Integration

## Overview

This email system uses **Gmail SMTP with Nodemailer** to send automated emails to clients. It replaced the previous Resend integration.

## Architecture

```
Frontend (React)
    ↓
API Call (useMutation)
    ↓
Convex Action (email/actions.ts)
    ↓
Notification Service (notification.ts)
    ↓
Email Service (service.ts)
    ↓
Gmail SMTP (nodemailer)
    ↓
Client's Inbox
```

## Email Types

### 1. Client Welcome Email ✅
**Trigger:** New client creation  
**Template:** `templates/ClientWelcomeTemplate.ts`  
**Action:** `sendClientWelcomeEmail`  
**Includes:** Case info, attorney details, next steps, payment info, portal link

### 2. Appointment Emails
- Confirmation
- Reminder
- Cancellation

### 3. Case Status Updates
- Status changes
- Milestone notifications

### 4. Billing Emails
- Invoices
- Invoice reminders
- Payment receipts
- Refund notifications

## Configuration

### Environment Variables (Convex Dashboard)

```bash
# Required
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx

# Firm Info (used in email templates)
FIRM_NAME=Your Law Firm Name
FIRM_ADDRESS=123 Law Street, Suite 100, City, State 12345
FIRM_PHONE=+1 (555) 123-4567
FIRM_EMAIL=contact@yourlawfirm.com
FIRM_WEBSITE=https://yourlawfirm.com

# Application
APP_URL=https://yourlawfirm.com
```

## Usage

### Sending Welcome Email

```typescript
// Backend (Convex Action)
import { api } from './_generated/api';

const clientId = await ctx.runMutation(api.clients.createWithWelcomeEmail, {
  name: "John Doe",
  email: "john@example.com",
  firstName: "John",
  lastName: "Doe",
  matterType: "Family Law",
  assignedAttorneyName: "Jane Smith, Esq.",
  assignedAttorneyEmail: "jane@lawfirm.com",
  assignedAttorneyPhone: "+1 (555) 123-4567",
});
```

```typescript
// Frontend (React)
import { useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';

const createClient = useMutation(api.clients.createWithWelcomeEmail);

await createClient({
  name: "John Doe",
  email: "john@example.com",
  firstName: "John",
  lastName: "Doe",
  matterType: "Family Law",
  assignedAttorneyName: "Jane Smith, Esq.",
  assignedAttorneyEmail: "jane@lawfirm.com",
  assignedAttorneyPhone: "+1 (555) 123-4567",
});
```

## Templates

All templates extend `BaseTemplate.ts` which provides:
- Consistent branding
- Mobile-responsive layout
- Professional styling
- Firm information footer

### Creating a New Template

```typescript
import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

export const createMyCustomEmail = (data: MyData) => {
  const content = `
    <h1>My Custom Email</h1>
    <p>Hello ${data.name},</p>
    <!-- Your content here -->
  `;
  
  return createBaseEmailTemplate(content, 'Preheader text');
};
```

## Email Service API

### sendEmail()

Low-level method for sending emails:

```typescript
await emailService.sendEmail({
  to: 'client@example.com',
  subject: 'Your Subject',
  html: '<h1>HTML Content</h1>',
  text: 'Plain text version', // Optional
  cc: ['cc@example.com'],     // Optional
  bcc: ['bcc@example.com'],   // Optional
  attachments: [{             // Optional
    filename: 'document.pdf',
    content: pdfBuffer
  }]
});
```

### logEmailActivity()

Logs email activity for tracking:

```typescript
await emailService.logEmailActivity({
  clientId: 'client-id',
  matterId: 'matter-id',      // Optional
  emailType: 'client_welcome',
  subject: 'Welcome Email',
  recipient: 'client@example.com',
  status: 'sent',             // or 'failed'
  errorMessage: 'Error text'  // Optional
});
```

## Notification Service Methods

High-level methods with built-in logging:

- `sendClientWelcomeEmail()`
- `sendAppointmentConfirmation()`
- `sendAppointmentReminder()`
- `sendAppointmentCancellation()`
- `sendCaseStatusUpdate()`
- `sendMilestoneNotification()`
- `sendInvoice()`
- `sendInvoiceReminder()`
- `sendPaymentReceipt()`
- `sendRefundNotification()`

## Error Handling

Emails are sent asynchronously and won't fail the parent operation:

```typescript
try {
  await ctx.runAction(internal.email.actions.sendClientWelcomeEmail, params);
  console.log('Welcome email sent');
} catch (error) {
  console.error('Failed to send welcome email:', error);
  // Client creation still succeeds
}
```

## Testing

### Test in Development

```bash
# 1. Set environment variables in Convex dashboard
# 2. Start dev server
npm run dev

# 3. Create a test client through the UI
# 4. Check logs
npx convex logs
```

### Test Email Delivery

Use your own email address to test:
- Check inbox for delivery
- Verify formatting on desktop
- Test on mobile devices
- Check spam folder if not received

## Troubleshooting

### Email Not Sending

1. **Check Convex logs:**
   ```bash
   npx convex logs
   ```

2. **Verify credentials:**
   - Convex Dashboard → Settings → Environment Variables
   - Ensure `GMAIL_USER` and `GMAIL_APP_PASSWORD` are set

3. **Regenerate App Password:**
   - https://myaccount.google.com/apppasswords
   - Delete old password
   - Create new one

4. **Check 2FA:**
   - Google Account → Security
   - Ensure 2-Step Verification is enabled

### Email Goes to Spam

1. **Warm up your email:**
   - Start with low volume
   - Gradually increase over weeks

2. **Improve deliverability:**
   - Add SPF/DKIM records to domain
   - Use professional email address
   - Avoid spam trigger words

3. **Ask recipients:**
   - Mark as "Not Spam"
   - Add sender to contacts

### Common Errors

| Error | Solution |
|-------|----------|
| `Gmail credentials are not configured` | Add `GMAIL_USER` and `GMAIL_APP_PASSWORD` to Convex |
| `Invalid login: 535-5.7.8 Username and Password not accepted` | Regenerate App Password, ensure 2FA enabled |
| `Connection timeout` | Check firewall, Gmail may be blocked |
| `Daily sending quota exceeded` | Gmail limit is 500/day for standard accounts |

## Limits

### Gmail Sending Limits

- **Standard Gmail:** 500 emails/day
- **Google Workspace:** 2,000 emails/day
- **Rate limit:** ~100 emails per batch

If you need higher limits:
1. Upgrade to Google Workspace
2. Use multiple sender accounts
3. Consider SendGrid/AWS SES for high volume

## Security

### Best Practices

✅ **DO:**
- Use App Passwords (not main password)
- Store credentials in Convex env vars only
- Rotate passwords every 90 days
- Monitor email logs for abuse
- Use HTTPS for portal links

❌ **DON'T:**
- Commit credentials to Git
- Share App Passwords
- Use regular Gmail password
- Send credentials via email
- Store credentials client-side

## Migration from Resend

### Before (Resend)
```typescript
import { Resend } from 'resend';
const resend = new Resend(process.env.RESEND_API_KEY);
await resend.emails.send({...});
```

### After (Gmail/Nodemailer)
```typescript
import nodemailer from 'nodemailer';
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});
await transporter.sendMail({...});
```

## File Structure

```
convex/email/
├── README.md                    # This file
├── config.ts                    # Email configuration
├── service.ts                   # Low-level email service (Gmail SMTP)
├── notification.ts              # High-level notification service
├── actions.ts                   # Convex actions (frontend API)
├── templates/
│   ├── BaseTemplate.ts          # Base HTML template
│   ├── ClientWelcomeTemplate.ts # Welcome email ✨ NEW
│   ├── AppointmentTemplates.ts  # Appointment emails
│   ├── CaseStatusTemplates.ts   # Case update emails
│   ├── InvoiceTemplates.ts      # Invoice emails
│   └── PaymentTemplates.ts      # Payment emails
```

## Support

For issues or questions:
1. Check this README
2. Review `GMAIL_INTEGRATION_SETUP.md` in project root
3. Check Convex logs: `npx convex logs`
4. Test with a personal email first

---

**Last Updated:** December 2024  
**Email Service:** Gmail via Nodemailer  
**Status:** ✅ Production Ready
