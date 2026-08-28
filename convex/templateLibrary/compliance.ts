import { CatalogTemplate, V } from "./types";

export const COMPLIANCE_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Data Processing Agreement",
    description: "Controller-processor terms compliant with the Data Protection Act, 2019.",
    category: "Compliance",
    practiceArea: "Data Protection",
    icon: "Lock",
    color: "#0d9488",
    tags: ["compliance"],
    difficulty: "intermediate",
    estimatedMinutes: 6,
    popularity: 47,
    templateContent: `DATA PROCESSING AGREEMENT
(Data Protection Act, No. 24 of 2019)

Made on {{date}} between:

DATA CONTROLLER: {{controller_name}} of {{controller_address}}
DATA PROCESSOR: {{processor_name}} of {{processor_address}}

1. SUBJECT AND PURPOSE OF PROCESSING
The Processor processes personal data on behalf of the Controller for the purpose of: {{processing_purpose}}
Categories of data subjects: {{data_subject_categories}}. Categories of data: {{data_categories}}

2. DURATION
For the period {{duration_terms}}

3. PROCESSOR OBLIGATIONS
The Processor shall:
(a) process data only on documented instructions from the Controller;
(b) ensure persons authorised to process are bound by confidentiality;
(c) implement appropriate technical and organisational security measures;
(d) not engage sub-processors without prior written authorisation, flowing down equivalent obligations;
(e) assist the Controller with data subject requests and breach notifications;
(f) notify the Controller of any personal data breach within 48 hours of awareness;
(g) delete or return all personal data at the end of the engagement.

4. DATA TRANSFERS
Cross-border transfers only with the Controller's authorisation and adequate safeguards under the Act.

5. AUDITS
The Controller may audit the Processor's compliance annually on reasonable notice.

6. LIABILITY AND INDEMNITY
Each party is liable for damages caused by its own breach of this Agreement.

7. GOVERNING LAW
Laws of Kenya.

SIGNED:
Data Controller: _____________________ Date: _______
Data Processor: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("controller_name", "Data Controller Name"),
      V("controller_address", "Controller Address"),
      V("processor_name", "Data Processor Name"),
      V("processor_address", "Processor Address"),
      V("processing_purpose", "Purpose of Processing", "textarea"),
      V("data_subject_categories", "Categories of Data Subjects", "textarea"),
      V("data_categories", "Categories of Data", "textarea"),
      V(
        "duration_terms",
        "Duration",
        "textarea",
        true,
        "of the underlying services agreement, ending when processing ceases."
      ),
    ],
  },
  {
    name: "Employee Confidentiality & IP Undertaking",
    description: "Standalone confidentiality and IP assignment undertaking signed by staff.",
    category: "Compliance",
    practiceArea: "Employment Law",
    icon: "ShieldCheck",
    color: "#6d28d9",
    tags: [],
    difficulty: "beginner",
    estimatedMinutes: 4,
    popularity: 45,
    templateContent: `EMPLOYEE CONFIDENTIALITY AND INTELLECTUAL PROPERTY UNDERTAKING

Made on {{date}} between {{employer_name}} (the "Company") and {{employee_name}}, ID No. {{employee_id}}, employed as {{job_title}} (the "Employee").

1. CONFIDENTIAL INFORMATION
The Employee shall not, during employment or at any time after, disclose or use for own benefit any confidential information of the Company, including customer lists, pricing, systems, know-how, plans and data.

2. INTELLECTUAL PROPERTY
All inventions, works, code, designs and materials created by the Employee in the course of employment vest exclusively in the Company on creation. The Employee waives moral rights to the extent permitted by law and will execute any documents needed to perfect the Company's title.

3. RETURN OF PROPERTY
On termination, the Employee returns all documents, devices and materials containing confidential information.

4. NON-SOLICITATION
For {{non_solicit_months}} months after termination, the Employee shall not solicit employees or customers with whom they dealt during employment.

5. ACKNOWLEDGMENT
The Employee confirms reading and understanding this Undertaking before signing.

Employee: _____________________ ID No.: __________ Date: _______

For the Company:
_____________________
Name/Title: {{authorised_signatory}}   Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("employer_name", "Company Name"),
      V("employee_name", "Employee Name"),
      V("employee_id", "Employee ID Number"),
      V("job_title", "Job Title"),
      V("non_solicit_months", "Non-Solicitation (months)", "text", true, "6"),
      V("authorised_signatory", "Authorised Signatory"),
    ],
  },
];
