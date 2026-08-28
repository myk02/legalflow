import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

export interface WelcomeEmailData {
    clientFirstName: string;
    clientFullName: string;
    clientEmail: string;
    caseNumber?: string;
    caseType: string;
    assignedAttorneyName: string;
    assignedAttorneyEmail: string;
    assignedAttorneyPhone: string;
    portalLink: string;
}

export const createClientWelcomeEmail = (data: WelcomeEmailData) => {
    const content = `
        <h1>Welcome to ${emailConfig.firm.name}! 👋</h1>
        
        <p>Dear ${data.clientFirstName},</p>
        
        <p>Thank you for choosing <strong>${emailConfig.firm.name}</strong> to represent you. We are honored to have the opportunity to serve you and are committed to providing exceptional legal services throughout your case.</p>
        
        <div class="info-box">
            <h2 style="margin-top: 0;">Your Case Information</h2>
            <div class="detail-row">
                <span class="detail-label">Client Name:</span>
                <span class="detail-value">${data.clientFullName}</span>
            </div>
            ${data.caseNumber ? `
            <div class="detail-row">
                <span class="detail-label">Case/Matter Number:</span>
                <span class="detail-value">${data.caseNumber}</span>
            </div>
            ` : ''}
            <div class="detail-row">
                <span class="detail-label">Case Type:</span>
                <span class="detail-value">${data.caseType}</span>
            </div>
        </div>

        <h2>Your Assigned Attorney</h2>
        <div class="info-box">
            <div class="detail-row">
                <span class="detail-label">Attorney Name:</span>
                <span class="detail-value">${data.assignedAttorneyName}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Email:</span>
                <span class="detail-value"><a href="mailto:${data.assignedAttorneyEmail}">${data.assignedAttorneyEmail}</a></span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Phone:</span>
                <span class="detail-value"><a href="tel:${data.assignedAttorneyPhone}">${data.assignedAttorneyPhone}</a></span>
            </div>
        </div>

        <h2>Next Steps</h2>
        <p>To ensure we can serve you effectively, please complete the following:</p>
        <ol style="color: #4b5563; margin-left: 20px; line-height: 1.8;">
            <li><strong>Schedule Your Initial Consultation:</strong> If you haven't already, please contact your assigned attorney to schedule a comprehensive consultation to discuss your case in detail.</li>
            <li><strong>Gather Required Documents:</strong> Begin collecting any relevant documents, contracts, correspondence, or evidence related to your case. Your attorney will provide a detailed list during your consultation.</li>
            <li><strong>Complete Client Intake Forms:</strong> You will receive additional forms to complete that help us understand your case better.</li>
            <li><strong>Review Our Engagement Letter:</strong> Please carefully review and sign our engagement letter, which outlines the terms of our representation.</li>
        </ol>

        <h2>Payment Information</h2>
        <p>We accept the following payment methods for your convenience:</p>
        <ul style="color: #4b5563; margin-left: 20px; line-height: 1.8;">
            <li>💳 <strong>Credit Card</strong> (Visa, MasterCard, American Express)</li>
            <li>💰 <strong>M-PESA</strong></li>
            <li>🏦 <strong>Bank Transfer / Wire Transfer</strong></li>
            <li>📝 <strong>Check</strong> (made payable to ${emailConfig.firm.name})</li>
        </ul>
        <p style="color: #6b7280; font-size: 14px;">Payment details and invoices will be sent separately. If you have questions about billing, please don't hesitate to ask.</p>

        <h2>Access Your Client Portal</h2>
        <p>We've created a secure client portal where you can:</p>
        <ul style="color: #4b5563; margin-left: 20px; line-height: 1.8;">
            <li>View case updates and status</li>
            <li>Access and upload documents</li>
            <li>Review invoices and make payments</li>
            <li>Communicate securely with your legal team</li>
            <li>Schedule appointments</li>
        </ul>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${data.portalLink}" class="button">Access Your Client Portal</a>
        </div>

        <div class="warning-box">
            <h3 style="margin-top: 0; color: #92400e;">Important Reminder</h3>
            <p style="margin-bottom: 0; color: #92400e;">Please do not send sensitive information via regular email. Use the secure client portal for all confidential communications and document sharing.</p>
        </div>

        <h2>We're Here to Help</h2>
        <p>Our team is dedicated to your success. If you have any questions or concerns at any time, please don't hesitate to reach out to your assigned attorney or our office.</p>
        
        <p style="margin-top: 30px;">Thank you again for trusting us with your legal matter. We look forward to working with you!</p>
        
        <p style="margin-top: 20px;">
            <strong>Best regards,</strong><br>
            The Team at ${emailConfig.firm.name}
        </p>
    `;

    return createBaseEmailTemplate(
        content, 
        `Welcome to ${emailConfig.firm.name} - Your legal journey begins here`
    );
};
