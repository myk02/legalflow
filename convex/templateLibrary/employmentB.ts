import { CatalogTemplate, V } from "./types";

export const EMPLOYMENT_TEMPLATES_B: CatalogTemplate[] = [
  {
    name: "Independent Contractor Agreement",
    description: "Hires a contractor for a project while keeping them off the payroll.",
    category: "Employment",
    practiceArea: "Employment Law",
    icon: "Wrench",
    color: "#7c3aed",
    tags: ["employment"],
    difficulty: "beginner",
    estimatedMinutes: 5,
    popularity: 66,
    templateContent: `INDEPENDENT CONTRACTOR AGREEMENT

Made on {{date}} between:

CONTRACTOR: {{contractor_name}} of {{contractor_address}}
CLIENT: {{client_name}} of {{client_address}}

1. SERVICES
The Contractor shall perform: {{project_description}}

2. INDEPENDENT STATUS
The Contractor is not an employee, controls the manner and method of work, supplies own tools and is responsible for own taxes.

3. TIMELINE
Start: {{start_date}}. Completion: {{end_date}}. Time is of the essence.

4. COMPENSATION
Project fee: KES {{fee}}, payable: {{payment_terms}}.

5. SUBCONTRACTING
Requires prior written consent.

6. INTELLECTUAL PROPERTY
On payment, all deliverables and IP therein belong exclusively to the Client; the Contractor retains portfolio display rights unless agreed otherwise.

7. CONFIDENTIALITY
Survives completion of the project.

8. TERMINATION
{{notice_period}} written notice or immediately for material breach.

9. GOVERNING LAW
Laws of Kenya.

SIGNED:
Contractor: _____________________ Date: _______
Client: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("contractor_name", "Contractor Name"),
      V("contractor_address", "Contractor Address"),
      V("client_name", "Client Name"),
      V("client_address", "Client Address"),
      V("project_description", "Project / Services Description", "textarea"),
      V("start_date", "Start Date", "date"),
      V("end_date", "End Date", "date"),
      V("fee", "Fee (KES)"),
      V("payment_terms", "Payment Terms", "textarea"),
      V("notice_period", "Notice Period", "text", true, "7 days"),
    ],
  },
  {
    name: "Job Offer Letter",
    description: "Formal offer of employment with key terms, conditions and acceptance block.",
    category: "Letters",
    practiceArea: "Employment Law",
    icon: "Mail",
    color: "#059669",
    tags: ["employment"],
    difficulty: "beginner",
    estimatedMinutes: 3,
    popularity: 64,
    templateContent: `{{date}}

{{candidate_name}}
{{candidate_address}}

Dear {{candidate_name}},

RE: OFFER OF EMPLOYMENT — {{job_title}}

Following your interviews, we are pleased to offer you the position of {{job_title}} at {{employer_name}} on the following terms:

1. START DATE: {{start_date}}
2. PROBATION: {{probation_months}} months, reviewable.
3. SALARY: KES {{salary}} gross per month, subject to statutory deductions (PAYE, NSSF, SHIF, Housing Levy).
4. WORK LOCATION: {{place_of_work}}
5. HOURS: {{working_hours}} hours per week.
6. LEAVE: 21 working days' annual leave plus public holidays.
7. REPORTING TO: {{reports_to}}
8. BENEFITS: {{benefits}}

CONDITIONS
This offer is conditional upon satisfactory references, proof of qualifications, valid ID/KRA PIN and a signed contract of service incorporating the Employment Act 2007 minimums.

ACCEPTANCE
To accept, sign and return this letter by {{acceptance_deadline}}, failing which the offer lapses. A formal employment contract will be issued before your start date.

We look forward to welcoming you.

Yours sincerely,

_____________________
{{signatory_name}}, {{signatory_title}}
For and on behalf of {{employer_name}}

ACCEPTED:
Signature: _____________________ Date: _______
Name: {{candidate_name}}`,
    variables: [
      V("date", "Letter Date", "date"),
      V("candidate_name", "Candidate Name"),
      V("candidate_address", "Candidate Address"),
      V("job_title", "Job Title"),
      V("employer_name", "Employer Name"),
      V("start_date", "Proposed Start Date", "date"),
      V("probation_months", "Probation (months)", "text", true, "3"),
      V("salary", "Monthly Salary (KES)"),
      V("place_of_work", "Work Location"),
      V("working_hours", "Hours/week", "text", true, "45"),
      V("reports_to", "Reports To"),
      V("benefits", "Benefits (optional)", "textarea", false),
      V("acceptance_deadline", "Acceptance Deadline", "date"),
      V("signatory_name", "Signatory Name"),
      V("signatory_title", "Signatory Title"),
    ],
  },
  {
    name: "Employment Termination Letter",
    description: "Lawful termination letter covering notice/pay in lieu and final dues.",
    category: "Letters",
    practiceArea: "Employment Law",
    icon: "DoorClosed",
    color: "#dc2626",
    tags: ["employment"],
    difficulty: "intermediate",
    estimatedMinutes: 4,
    popularity: 58,
    templateContent: `{{date}}

{{employee_name}}
{{employee_address}}

DELIVERY: By hand and registered post/email

Dear {{employee_name}},

RE: TERMINATION OF EMPLOYMENT

Reference is made to your contract of employment dated {{employment_start_date}}.

{{termination_paragraph}}

FINAL DUES
You will receive, processed through payroll by {{final_pay_date}}:
• Salary earned up to the last working day;
• Pay in lieu of notice: {{notice_amount}};
• Accrued untaken leave pay for {{leave_days}} days;
• Certificate of service (issued on clearance).

CLEARANCE
Kindly return all company property to {{clearance_officer}} by {{return_deadline}} and complete the exit clearance form. Confidentiality obligations continue to apply.

We thank you for your service and wish you well.

Yours faithfully,

_____________________
{{signatory_name}}, {{signatory_title}}
For and on behalf of {{company_name}}`,
    variables: [
      V("date", "Letter Date", "date"),
      V("employee_name", "Employee Name"),
      V("employee_address", "Employee Address"),
      V("employment_start_date", "Original Start Date", "date"),
      V(
        "termination_paragraph",
        "Termination Paragraph",
        "textarea",
        true,
        "Your employment is terminated with effect from the date of this letter on one month's written notice in line with Section 35 of the Employment Act, 2007."
      ),
      V("final_pay_date", "Final Pay Date", "date"),
      V("notice_amount", "Notice Pay Amount"),
      V("leave_days", "Untaken Leave Days"),
      V("clearance_officer", "Clearance Officer"),
      V("return_deadline", "Property Return Deadline", "date"),
      V("signatory_name", "Signatory Name"),
      V("signatory_title", "Signatory Title"),
      V("company_name", "Company Name"),
    ],
  },
];
