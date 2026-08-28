import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

export interface CaseUpdateEmailData {
    clientFirstName: string;
    clientFullName: string;
    clientEmail: string;
    matterNumber: string;
    matterType: string;
    matterTitle: string;
    currentStatus: string;
    updateType: 'status_change' | 'new_note' | 'milestone';
    updateContent: string;
    previousStatus?: string;
    nextSteps?: string;
    actionItems?: string[];
    upcomingDeadlines?: Array<{
        title: string;
        date: string;
        daysUntil: number;
    }>;
    courtDates?: Array<{
        title: string;
        date: string;
        location: string;
    }>;
    attorneyName: string;
    attorneyEmail: string;
    attorneyPhone: string;
    matterId: string;
    updateDate: string;
}

export const createCaseUpdateEmail = (data: CaseUpdateEmailData) => {
    const getStatusColor = (status: string) => {
        const statusLower = status.toLowerCase();
        if (statusLower.includes('closed') || statusLower.includes('settled')) return '#10b981';
        if (statusLower.includes('active') || statusLower.includes('progress')) return '#3b82f6';
        if (statusLower.includes('awaiting') || statusLower.includes('pending')) return '#f59e0b';
        if (statusLower.includes('filed')) return '#8b5cf6';
        return '#6b7280';
    };

    const getUpdateTitle = () => {
        if (data.updateType === 'status_change') {
            return '📋 Case Status Update';
        } else if (data.updateType === 'milestone') {
            return '🎯 Important Milestone Reached';
        } else {
            return '📝 New Case Note Added';
        }
    };

    const content = `
        <h1>${getUpdateTitle()}</h1>
        
        <p>Dear ${data.clientFirstName},</p>
        
        <p>We are writing to provide you with an important update regarding your case.</p>
        
        <!-- Case Information Box -->
        <div class="info-box">
            <h2 style="margin-top: 0;">Case Information</h2>
            <div class="detail-row">
                <span class="detail-label">Case/Matter Number:</span>
                <span class="detail-value"><strong>${data.matterNumber}</strong></span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Case Type:</span>
                <span class="detail-value">${data.matterType}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Matter Title:</span>
                <span class="detail-value">${data.matterTitle}</span>
            </div>
            ${data.updateType === 'status_change' && data.previousStatus ? `
            <div class="detail-row">
                <span class="detail-label">Previous Status:</span>
                <span class="detail-value" style="color: ${getStatusColor(data.previousStatus)};">${data.previousStatus}</span>
            </div>
            ` : ''}
            <div class="detail-row">
                <span class="detail-label">Current Status:</span>
                <span class="detail-value" style="color: ${getStatusColor(data.currentStatus)}; font-weight: 600;">${data.currentStatus}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Update Date:</span>
                <span class="detail-value">${data.updateDate}</span>
            </div>
        </div>

        <!-- Update Content -->
        <h2>${data.updateType === 'status_change' ? 'Status Change Details' : 'Update Details'}</h2>
        <div style="background-color: #f9fafb; border-radius: 6px; padding: 20px; margin: 20px 0;">
            <p style="margin: 0; white-space: pre-wrap;">${data.updateContent}</p>
        </div>

        <!-- Next Steps -->
        ${data.nextSteps ? `
        <h2>Next Steps</h2>
        <p>${data.nextSteps}</p>
        ` : ''}

        <!-- Action Items -->
        ${data.actionItems && data.actionItems.length > 0 ? `
        <div class="info-box" style="background-color: #eff6ff;">
            <h3 style="margin-top: 0; color: #1e3a8a;">✅ Required Actions</h3>
            <ul style="margin: 10px 0 0 20px; color: #4b5563; line-height: 1.8;">
                ${data.actionItems.map(item => `<li>${item}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        <!-- Upcoming Deadlines -->
        ${data.upcomingDeadlines && data.upcomingDeadlines.length > 0 ? `
        <div class="warning-box">
            <h3 style="margin-top: 0; color: #92400e;">⏰ Upcoming Deadlines</h3>
            ${data.upcomingDeadlines.map(deadline => {
                const urgencyClass = deadline.daysUntil <= 7 ? 'color: #dc2626; font-weight: 600;' : deadline.daysUntil <= 14 ? 'color: #f59e0b;' : 'color: #6b7280;';
                return `
                <div class="detail-row" style="border-color: #fde68a;">
                    <span class="detail-label">${deadline.title}</span>
                    <span class="detail-value" style="${urgencyClass}">
                        ${deadline.date}
                        ${deadline.daysUntil <= 14 ? ` (${deadline.daysUntil} days)` : ''}
                    </span>
                </div>
                `;
            }).join('')}
        </div>
        ` : ''}

        <!-- Court Dates -->
        ${data.courtDates && data.courtDates.length > 0 ? `
        <div class="info-box" style="background-color: #fef3c7; border-left-color: #f59e0b;">
            <h3 style="margin-top: 0; color: #92400e;">⚖️ Upcoming Court Dates</h3>
            ${data.courtDates.map(courtDate => `
            <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px solid #fde68a;">
                <div style="font-weight: 600; color: #92400e;">${courtDate.title}</div>
                <div style="color: #92400e; font-size: 14px; margin-top: 5px;">
                    📅 ${courtDate.date}<br>
                    📍 ${courtDate.location}
                </div>
            </div>
            `).join('')}
        </div>
        ` : ''}

        <!-- View Full Case Details -->
        <div style="text-align: center; margin: 30px 0;">
            <a href="${emailConfig.appUrl}/portal?matter=${data.matterId}" class="button">
                View Full Case Details in Portal
            </a>
        </div>

        <!-- Attorney Contact Information -->
        <h2>Your Attorney</h2>
        <div class="info-box">
            <div class="detail-row">
                <span class="detail-label">Attorney Name:</span>
                <span class="detail-value"><strong>${data.attorneyName}</strong></span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Email:</span>
                <span class="detail-value">
                    <a href="mailto:${data.attorneyEmail}" style="color: #3b82f6; text-decoration: none;">
                        ${data.attorneyEmail}
                    </a>
                </span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Phone:</span>
                <span class="detail-value">
                    <a href="tel:${data.attorneyPhone}" style="color: #3b82f6; text-decoration: none;">
                        ${data.attorneyPhone}
                    </a>
                </span>
            </div>
        </div>

        <!-- Questions -->
        <h2>Questions or Concerns?</h2>
        <p>If you have any questions about this update or your case, please don't hesitate to contact your attorney directly using the information above, or reach out to our office:</p>
        <ul style="margin-left: 20px; color: #4b5563; line-height: 1.8;">
            <li>📞 Phone: ${emailConfig.firm.phone}</li>
            <li>📧 Email: ${emailConfig.firm.email}</li>
        </ul>

        <!-- Security Reminder -->
        <div class="warning-box" style="margin-top: 30px;">
            <h3 style="margin-top: 0; color: #92400e;">🔒 Important Reminder</h3>
            <p style="margin-bottom: 0; color: #92400e;">
                For your security and privacy, please use the secure client portal to view detailed case information and upload sensitive documents. 
                Do not send confidential information via regular email.
            </p>
        </div>

        <!-- Closing -->
        <p style="margin-top: 30px;">
            We will continue to keep you informed of any significant developments in your case. 
            Thank you for your continued trust in our representation.
        </p>
        
        <p style="margin-top: 20px;">
            <strong>Best regards,</strong><br>
            ${data.attorneyName}<br>
            ${emailConfig.firm.name}
        </p>
    `;

    return createBaseEmailTemplate(
        content, 
        `Update on your case: ${data.matterTitle}`
    );
};
