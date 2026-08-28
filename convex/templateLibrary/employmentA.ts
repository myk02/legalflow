import { CatalogTemplate, V } from "./types";

export const EMPLOYMENT_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Employment Contract (Permanent)",
    description: "Section 10 Employment Act 2007 contract: duties, pay, leave, sick leave, notice.",
    category: "Employment",
    practiceArea: "Employment Law",
    icon: "Briefcase",
    color: "#2563eb",
    tags: ["popular", "employment"],
    difficulty: "intermediate",
    estimatedMinutes: 7,
    popularity: 96,
    templateContent: `EMPLOYMENT CONTRACT
(Compliant with the Employment Act, No. 11 of 2007)

Made on {{date}} between:

EMPLOYER: {{employer_name}} of {{employer_address}}
EMPLOYEE: {{employee_name}}, ID No. {{employee_id}}, of {{employee_address}}

1. POSITION AND DUTIES
The Employee is employed as {{job_title}} reporting to {{reports_to}}. Duties: {{job_duties}}
Reasonable additional duties consistent with the role may be assigned.

2. START DATE AND TYPE
Employment begins on {{start_date}} on a permanent basis.
PROBATION: The first {{probation_months}} months constitute probation, during which either party may terminate with 7 days' notice or 7 days' pay in lieu (Section 42).

3. PLACE OF WORK
{{place_of_work}}

4. HOURS OF WORK
{{working_hours}} hours per week over {{days_per_week}} days, exclusive of meal breaks.

5. REMUNERATION
Gross monthly salary: KES {{salary}}, paid on or before the last day of each month, less statutory deductions (PAYE, NSSF, SHIF, Housing Levy).

6. ANNUAL LEAVE
21 working days' paid annual leave per completed year of service, plus public holidays (Section 28).

7. SICK LEAVE
After two consecutive months of service: 30 days' sick leave per year — first 15 at full pay, next 15 at half pay — subject to a medical certificate (Section 30).

8. STATUTORY CONTRIBUTIONS
The Employer registers and remits NSSF (Act No. 47 of 2013), SHIF and Housing Levy as applicable.

9. CONFIDENTIALITY
Survives termination of employment.

10. TERMINATION
Either party may terminate by {{notice_period}} written notice or salary in lieu (Section 35). Summary dismissal follows Section 44 with due process under Section 41.

11. DISPUTES
Internal grievance procedures first, then the labour office or Employment and Labour Relations Court.

SIGNED:
For the Employer: _____________________ Date: _______
Employee: _____________________ Date: _______`,
    variables: [
      V("date", "Contract Date", "date"),
      V("employer_name", "Employer Name"),
      V("employer_address", "Employer Address"),
      V("employee_name", "Employee Name"),
      V("employee_id", "Employee ID Number"),
      V("employee_address", "Employee Address"),
      V("job_title", "Job Title"),
      V("reports_to", "Reports To"),
      V("job_duties", "Duties", "textarea"),
      V("start_date", "Start Date", "date"),
      V("probation_months", "Probation (months)", "text", true, "3"),
      V("place_of_work", "Place of Work"),
      V("working_hours", "Hours per week", "text", true, "45"),
      V("days_per_week", "Days per week", "text", true, "5"),
      V("salary", "Gross Monthly Salary (KES)"),
      V("notice_period", "Termination Notice", "text", true, "one month"),
    ],
  },
  {
    name: "Fixed-Term Employment Contract",
    description: "Time-bound contract with automatic expiry and renewal terms.",
    category: "Employment",
    practiceArea: "Employment Law",
    icon: "CalendarClock",
    color: "#2563eb",
    tags: ["employment"],
    difficulty: "beginner",
    estimatedMinutes: 5,
    popularity: 72,
    templateContent: `FIXED-TERM EMPLOYMENT CONTRACT
(Employment Act, No. 11 of 2007)

Made on {{date}} between:

EMPLOYER: {{employer_name}} of {{employer_address}}
EMPLOYEE: {{employee_name}}, ID No. {{employee_id}}, of {{employee_address}}

1. TERM
Fixed term from {{start_date}} to {{end_date}}. The contract expires automatically on the end date without need for notice.
Renewal is only by written agreement before expiry and creates no expectation of permanence.

2. POSITION AND DUTIES
Position: {{job_title}}. Duties: {{job_duties}}

3. PLACE OF WORK: {{place_of_work}}

4. HOURS OF WORK: {{working_hours}} hours per week over {{days_per_week}} days.

5. REMUNERATION
KES {{salary}} gross per month, less statutory deductions (PAYE, NSSF, SHIF, Housing Levy).

6. LEAVE
Annual leave accrues at 1.75 days per month worked; sick leave per Sections 29–30 pro-rated.

7. TERMINATION DURING TERM
For cause per Section 44, or {{notice_period}} written notice either side.

8. CONFIDENTIALITY AND PROPERTY
Confidentiality survives expiry; all employer property is returned on or before expiry.

SIGNED:
Employer: _____________________ Date: _______
Employee: _____________________ Date: _______`,
    variables: [
      V("date", "Contract Date", "date"),
      V("employer_name", "Employer Name"),
      V("employer_address", "Employer Address"),
      V("employee_name", "Employee Name"),
      V("employee_id", "Employee ID Number"),
      V("employee_address", "Employee Address"),
      V("start_date", "Start Date", "date"),
      V("end_date", "End Date", "date"),
      V("job_title", "Job Title"),
      V("job_duties", "Duties", "textarea"),
      V("place_of_work", "Place of Work"),
      V("working_hours", "Hours/week", "text", true, "45"),
      V("days_per_week", "Days/week", "text", true, "5"),
      V("salary", "Monthly Salary (KES)"),
      V("notice_period", "Mid-term Notice", "text", true, "14 days"),
    ],
  },
  {
    name: "Casual Employment Contract",
    description: "Day-wage casual engagement compliant with Section 2 and Section 37 conversion.",
    category: "Employment",
    practiceArea: "Employment Law",
    icon: "Hammer",
    color: "#0891b2",
    tags: ["employment"],
    difficulty: "beginner",
    estimatedMinutes: 4,
    popularity: 48,
    templateContent: `CASUAL EMPLOYMENT CONTRACT
(Employment Act, No. 11 of 2007 — a "casual employee" works for daily wages and is not engaged for longer than necessary to complete a specific task)

Made on {{date}} between:

EMPLOYER: {{employer_name}} of {{employer_address}}
EMPLOYEE: {{employee_name}}, ID No. {{employee_id}}, Phone: {{employee_phone}}

1. ENGAGEMENT
Casual/daily engagement to perform: {{work_description}} at {{work_location}}.

2. WAGES
Daily wage: KES {{daily_wage}}, payable at the end of each working day. No work, no pay, save as provided by law.

3. HOURS
Normal daily hours: {{daily_hours}}. Extra hours are compensated as overtime at legal rates.

4. CONVERSION TO MONTHLY TERMS
If engaged continuously for one month or recurring monthly tasks, the engagement converts into monthly terms under Section 37, deemed effective from the start date.

5. SAFETY AND CONDUCT
Site safety rules apply; protective equipment provided must be used.

6. TERMINATION
Ends at completion of each task/day; misconduct justifies immediate release without pay for that day.

SIGNED:
Employer: _____________________ Date: _______
Employee: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("employer_name", "Employer Name"),
      V("employer_address", "Employer Address"),
      V("employee_name", "Employee Name"),
      V("employee_id", "Employee ID Number"),
      V("employee_phone", "Employee Phone"),
      V("work_description", "Work Description", "textarea"),
      V("work_location", "Work Location"),
      V("daily_wage", "Daily Wage (KES)"),
      V("daily_hours", "Daily Hours", "text", true, "8"),
    ],
  },
];
