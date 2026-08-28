import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

interface CaseStatusUpdate {
    clientName: string;
    matterTitle: string;
    caseNumber: string;
    previousStatus: string;
    newStatus: string;
    updateDate: string;
    lawyerName: string;
    updateDetails: string;
    nextSteps?: string;
    upcomingDeadlines?: Array<{
        task: string;
        date: string;
    }>;
    matterId: string;
}

export const createCaseStatusUpdateEmail = (update: CaseStatusUpdate) => {
    const getStatusColor = (status: string) => {
        const statusLower = status.toLowerCase();
        if (statusLower.includes('closed') || statusLower.includes('settled')) return '#10b981';
        if (statusLower.includes('active') || statusLower.includes('progress')) return '#3b82f6';
        if (statusLower.includes('awaiting')) return '#f59e0b';
        return '#6b7280';
    };

    const content = `
    <h1>Case Status Update</h1>
    
    <p>Dear ${update.clientName},</p>
    
    <p>We are writing to inform you of an important update regarding your case.</p>
    
    <div class="info-box">
      <h2 style="margin-top: 0;">Case Information</h2>
      <div class="detail-row">
        <span class="detail-label">Matter:</span>
        <span class="detail-value">${update.matterTitle}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Case Number:</span>
        <span class="detail-value">${update.caseNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Previous Status:</span>
        <span class="detail-value" style="color: ${getStatusColor(update.previousStatus)};">${update.previousStatus}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">New Status:</span>
        <span class="detail-value" style="color: ${getStatusColor(update.newStatus)}; font-weight: 600;">${update.newStatus}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Update Date:</span>
        <span class="detail-value">${update.updateDate}</span>
      </div>
    </div>
    
    <h2>Update Details</h2>
    <p>${update.updateDetails}</p>
    
    ${update.nextSteps ? `
    <h2>Next Steps</h2>
    <p>${update.nextSteps}</p>
    ` : ''}
    
    ${update.upcomingDeadlines && update.upcomingDeadlines.length > 0 ? `
    <div class="warning-box">
      <h3 style="margin-top: 0; color: #f59e0b;">⏰ Upcoming Deadlines</h3>
      ${update.upcomingDeadlines.map(deadline => `
        <div class="detail-row" style="border-color: #fde68a;">
          <span class="detail-label">${deadline.task}</span>
          <span class="detail-value">${deadline.date}</span>
        </div>
      `).join('')}
    </div>
    ` : ''}
    
    <a href="${emailConfig.appUrl}/matters/${update.matterId}" class="button">View Full Case Details</a>
    
    <h2>Questions or Concerns?</h2>
    <p>If you have any questions about this update or your case, please don't hesitate to contact us:</p>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Phone: ${emailConfig.firm.phone}</li>
      <li>Email: ${emailConfig.firm.email}</li>
    </ul>
    
    <p>We will continue to keep you informed of any significant developments in your case.</p>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>${update.lawyerName}</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Case Update: ${update.matterTitle} - Now ${update.newStatus}`);
};

export const createMilestoneUpdateEmail = (details: {
    clientName: string;
    matterTitle: string;
    milestone: string;
    description: string;
    lawyerName: string;
    date: string;
}) => {
    const content = `
    <h1>🎯 Important Milestone Reached</h1>
    
    <p>Dear ${details.clientName},</p>
    
    <p>We are pleased to inform you that your case has reached an important milestone.</p>
    
    <div class="info-box">
      <h2 style="margin-top: 0;">Milestone Details</h2>
      <p style="font-size: 18px; font-weight: 600; color: #1e3a8a; margin: 15px 0;">
        ${details.milestone}
      </p>
      <p style="margin: 0;"><strong>Case:</strong> ${details.matterTitle}</p>
      <p style="margin: 5px 0 0 0;"><strong>Date:</strong> ${details.date}</p>
    </div>
    
    <h2>What This Means</h2>
    <p>${details.description}</p>
    
    <p>This is a significant step forward in your case, and we wanted to ensure you were promptly informed.</p>
    
    <p>As always, if you have any questions or concerns, please feel free to reach out to us.</p>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>${details.lawyerName}</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Milestone Reached: ${details.milestone}`);
};
