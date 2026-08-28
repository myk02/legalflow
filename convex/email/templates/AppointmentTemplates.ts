import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

interface AppointmentDetails {
    clientName: string;
    appointmentType: string;
    date: string;
    time: string;
    duration: string;
    location: string;
    lawyerName: string;
    matterTitle?: string;
    notes?: string;
    videoConferenceLink?: string;
    appointmentId: string;
}

export const createAppointmentConfirmationEmail = (details: AppointmentDetails) => {
    const content = `
    <h1>Appointment Confirmed</h1>
    
    <p>Dear ${details.clientName},</p>
    
    <p>This email confirms your upcoming appointment with ${details.lawyerName} at ${emailConfig.firm.name}.</p>
    
    <div class="info-box">
      <h2 style="margin-top: 0;">Appointment Details</h2>
      <div class="detail-row">
        <span class="detail-label">Type:</span>
        <span class="detail-value">${details.appointmentType}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Date:</span>
        <span class="detail-value">${details.date}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Time:</span>
        <span class="detail-value">${details.time}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Duration:</span>
        <span class="detail-value">${details.duration}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Location:</span>
        <span class="detail-value">${details.location}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Attorney:</span>
        <span class="detail-value">${details.lawyerName}</span>
      </div>
      ${details.matterTitle ? `
      <div class="detail-row">
        <span class="detail-label">Matter:</span>
        <span class="detail-value">${details.matterTitle}</span>
      </div>
      ` : ''}
    </div>
    
    ${details.videoConferenceLink ? `
    <div class="info-box">
      <h3 style="margin-top: 0; color: #3b82f6;">Virtual Meeting</h3>
      <p>This appointment will be conducted via video conference.</p>
      <a href="${details.videoConferenceLink}" class="button">Join Video Meeting</a>
      <p style="font-size: 14px; color: #6b7280;">Please join a few minutes early to test your connection.</p>
    </div>
    ` : ''}
    
    ${details.notes ? `
    <h2>Additional Notes</h2>
    <p>${details.notes}</p>
    ` : ''}
    
    <div class="warning-box">
      <p style="margin: 0;"><strong>Need to reschedule?</strong></p>
      <p style="margin: 5px 0 0 0;">Please contact us at least 24 hours in advance at ${emailConfig.firm.phone} or ${emailConfig.firm.email}</p>
    </div>
    
    <h2>What to Bring</h2>
    <ul style="color: #4b5563; margin-left: 20px;">
      <li>Valid photo identification</li>
      <li>Any relevant documents related to your case</li>
      <li>List of questions you'd like to discuss</li>
    </ul>
    
    <p>We look forward to meeting with you. If you have any questions before your appointment, please don't hesitate to contact us.</p>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>${details.lawyerName}</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Appointment confirmed for ${details.date} at ${details.time}`);
};

export const createAppointmentReminderEmail = (details: AppointmentDetails) => {
    const content = `
    <h1>Appointment Reminder</h1>
    
    <p>Dear ${details.clientName},</p>
    
    <p>This is a friendly reminder about your upcoming appointment with ${details.lawyerName}.</p>
    
    <div class="warning-box">
      <h2 style="margin-top: 0; color: #f59e0b;">⏰ Appointment Tomorrow</h2>
      <div class="detail-row" style="border: none; padding: 8px 0;">
        <span class="detail-label">Date:</span>
        <span class="detail-value">${details.date}</span>
      </div>
      <div class="detail-row" style="border: none; padding: 8px 0;">
        <span class="detail-label">Time:</span>
        <span class="detail-value">${details.time}</span>
      </div>
      <div class="detail-row" style="border: none; padding: 8px 0;">
        <span class="detail-label">Location:</span>
        <span class="detail-value">${details.location}</span>
      </div>
    </div>
    
    ${details.videoConferenceLink ? `
    <a href="${details.videoConferenceLink}" class="button">Join Video Meeting</a>
    ` : ''}
    
    <p>Please arrive 10 minutes early if this is an in-person meeting. Don't forget to bring any documents we requested.</p>
    
    <p>If you need to cancel or reschedule, please contact us immediately at ${emailConfig.firm.phone}.</p>
    
    <p>
      Best regards,<br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Reminder: Your appointment is tomorrow at ${details.time}`);
};

export const createAppointmentCancellationEmail = (details: AppointmentDetails, reason?: string) => {
    const content = `
    <h1>Appointment Cancelled</h1>
    
    <p>Dear ${details.clientName},</p>
    
    <p>This email confirms that your appointment scheduled for <strong>${details.date} at ${details.time}</strong> has been cancelled.</p>
    
    ${reason ? `
    <div class="info-box">
      <p style="margin: 0;"><strong>Reason:</strong> ${reason}</p>
    </div>
    ` : ''}
    
    <h2>Cancelled Appointment Details</h2>
    <div style="background-color: #f9fafb; padding: 20px; border-radius: 4px; margin: 20px 0;">
      <p><strong>Type:</strong> ${details.appointmentType}</p>
      <p><strong>Date:</strong> ${details.date}</p>
      <p><strong>Time:</strong> ${details.time}</p>
      <p><strong>Attorney:</strong> ${details.lawyerName}</p>
    </div>
    
    <h2>Next Steps</h2>
    <p>If you would like to reschedule this appointment, please contact us at:</p>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Phone: ${emailConfig.firm.phone}</li>
      <li>Email: ${emailConfig.firm.email}</li>
    </ul>
    
    <a href="${emailConfig.appUrl}/appointments/schedule" class="button">Schedule New Appointment</a>
    
    <p>We apologize for any inconvenience this may cause.</p>
    
    <p>
      Best regards,<br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Appointment cancelled - ${details.date}`);
};
