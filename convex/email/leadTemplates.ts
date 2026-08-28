/**
 * Email Templates for Lead Management
 * Automated emails for different stages of the lead pipeline
 */

export const leadEmailTemplates = {
  // Welcome email for new leads
  welcome: {
    subject: "Welcome! We've Received Your Inquiry",
    html: (leadName: string, practiceArea?: string) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #10b981 0%, #14b8a6 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Thank You for Reaching Out!</h1>
            </div>
            <div class="content">
              <p>Dear ${leadName},</p>
              
              <p>Thank you for contacting us${practiceArea ? ` regarding ${practiceArea}` : ''}. We've received your inquiry and our team is reviewing your case details.</p>
              
              <p><strong>What Happens Next?</strong></p>
              <ul>
                <li>Our team will review your inquiry within 24 hours</li>
                <li>We'll contact you to discuss your case in detail</li>
                <li>If appropriate, we'll schedule a consultation meeting</li>
              </ul>
              
              <p>In the meantime, feel free to access our client portal to track your case status and upload any relevant documents.</p>
              
              <a href="${process.env.CONVEX_SITE_URL}/portal" class="button">Access Client Portal</a>
              
              <p>If you have any urgent questions, please don't hesitate to contact us directly.</p>
              
              <p>Best regards,<br>The Legal Team</p>
            </div>
            <div class="footer">
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },

  // Follow-up email after 24h for contacted leads
  followUp24h: {
    subject: "Following Up on Your Legal Inquiry",
    html: (leadName: string) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .cta-box { background: white; border-left: 4px solid #3b82f6; padding: 20px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Let's Move Forward</h1>
            </div>
            <div class="content">
              <p>Dear ${leadName},</p>
              
              <p>We wanted to follow up on our recent conversation about your legal matter. We're committed to helping you resolve your case efficiently and effectively.</p>
              
              <div class="cta-box">
                <p><strong>Ready to take the next step?</strong></p>
                <p>Schedule a consultation with one of our experienced attorneys to discuss your case in detail.</p>
              </div>
              
              <a href="${process.env.CONVEX_SITE_URL}/intake" class="button">Schedule Consultation</a>
              
              <p><strong>Why Choose Us?</strong></p>
              <ul>
                <li>Expert legal representation with proven results</li>
                <li>Personalized attention to your case</li>
                <li>Transparent communication throughout the process</li>
                <li>Flexible payment options available</li>
              </ul>
              
              <p>If you have any questions or need additional information, please reply to this email or call us directly.</p>
              
              <p>We look forward to working with you.</p>
              
              <p>Best regards,<br>The Legal Team</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },

  // Reminder email after 72h for leads with no response
  reminder72h: {
    subject: "Don't Miss Out - Your Legal Matter Awaits",
    html: (leadName: string) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #f59e0b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .urgency-box { background: #fef3c7; border: 2px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 6px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Time-Sensitive Legal Matter</h1>
            </div>
            <div class="content">
              <p>Dear ${leadName},</p>
              
              <p>We noticed we haven't heard back from you regarding your legal inquiry. We understand that legal matters can be overwhelming, but time is often critical.</p>
              
              <div class="urgency-box">
                <p><strong>⚠️ Important Reminder:</strong></p>
                <p>Legal deadlines and statutes of limitations can significantly impact your case. Don't let valuable time slip away.</p>
              </div>
              
              <p><strong>We're Here to Help</strong></p>
              <p>Our team is ready to:</p>
              <ul>
                <li>Assess your case at no obligation</li>
                <li>Explain your legal options clearly</li>
                <li>Provide a roadmap for resolution</li>
                <li>Answer all your questions</li>
              </ul>
              
              <a href="${process.env.CONVEX_SITE_URL}/intake" class="button">Contact Us Now</a>
              
              <p>If you've already found representation or no longer need our services, we understand. Simply reply to this email to let us know, and we'll close your inquiry.</p>
              
              <p>Otherwise, we encourage you to reach out soon. Your peace of mind is our priority.</p>
              
              <p>Best regards,<br>The Legal Team</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },

  // Proposal email for qualified leads
  proposal: {
    subject: "Your Personalized Legal Proposal",
    html: (leadName: string, practiceArea?: string) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #8b5cf6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .proposal-box { background: white; padding: 20px; margin: 20px 0; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 Your Custom Legal Proposal</h1>
            </div>
            <div class="content">
              <p>Dear ${leadName},</p>
              
              <p>Thank you for meeting with us. Based on our consultation, we've prepared a customized proposal for your ${practiceArea || 'legal matter'}.</p>
              
              <div class="proposal-box">
                <h3>What's Included:</h3>
                <ul>
                  <li>Comprehensive case analysis</li>
                  <li>Detailed service scope</li>
                  <li>Transparent fee structure</li>
                  <li>Expected timeline and milestones</li>
                  <li>Team member assignments</li>
                </ul>
              </div>
              
              <a href="${process.env.CONVEX_SITE_URL}/portal" class="button">View Full Proposal</a>
              
              <p><strong>Next Steps:</strong></p>
              <ol>
                <li>Review the proposal at your convenience</li>
                <li>Contact us with any questions</li>
                <li>Sign the engagement letter to proceed</li>
              </ol>
              
              <p>We're excited about the opportunity to represent you and look forward to achieving a successful outcome together.</p>
              
              <p>Best regards,<br>The Legal Team</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },

  // Status update email
  statusUpdate: {
    subject: "Update on Your Legal Inquiry Status",
    html: (leadName: string, newStatus: string) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
            .status-badge { display: inline-block; background: #10b981; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Status Update</h1>
            </div>
            <div class="content">
              <p>Dear ${leadName},</p>
              
              <p>We wanted to update you on the status of your legal inquiry.</p>
              
              <p>Your current status: <span class="status-badge">${newStatus}</span></p>
              
              <p>You can always check your status and case details through our client portal.</p>
              
              <p>If you have any questions, please don't hesitate to contact us.</p>
              
              <p>Best regards,<br>The Legal Team</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
};

export type LeadEmailTemplate = keyof typeof leadEmailTemplates;
