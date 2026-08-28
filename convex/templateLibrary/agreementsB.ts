import { CatalogTemplate, V } from "./types";

export const AGREEMENT_TEMPLATES_B: CatalogTemplate[] = [
  {
    name: "Consultancy Agreement",
    description: "Engages a consultant on defined deliverables with confidentiality built in.",
    category: "Contracts",
    practiceArea: "Commercial",
    icon: "Briefcase",
    color: "#8b5cf6",
    tags: ["business"],
    difficulty: "beginner",
    estimatedMinutes: 6,
    popularity: 78,
    templateContent: `CONSULTANCY AGREEMENT

Made on {{date}} between:

CONSULTANT: {{consultant_name}} of {{consultant_address}}
CLIENT: {{client_name}} of {{client_address}}

1. ENGAGEMENT
The Client engages the Consultant to provide: {{scope_of_work}}

2. INDEPENDENT CONTRACTOR
The Consultant is an independent contractor and not an employee, agent or partner of the Client, and is responsible for own taxes and statutory deductions.

3. DELIVERABLES AND TIMELINE
Deliverables: {{deliverables}}
Completion date: {{completion_date}}

4. FEES
The Client shall pay a fee of {{fee}} as follows: {{payment_schedule}}.

5. CONFIDENTIALITY
The Consultant shall not disclose any proprietary information of the Client during or after the engagement.

6. INTELLECTUAL PROPERTY
All work product produced under this Agreement vests in the Client on creation, subject to payment in full.

7. NON-SOLICITATION
During the engagement and for six months after, the Consultant shall not solicit the Client's employees or clients introduced under this engagement.

8. TERMINATION
Either party may terminate with {{notice_days}} days' written notice; work completed is payable pro-rata.

9. GOVERNING LAW
Kenyan law governs this Agreement.

SIGNED:
Consultant: _____________________ Date: _______
For and on behalf of the Client: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("consultant_name", "Consultant Name"),
      V("consultant_address", "Consultant Address", "textarea"),
      V("client_name", "Client / Company Name"),
      V("client_address", "Client Address", "textarea"),
      V("scope_of_work", "Scope of Work", "textarea"),
      V("deliverables", "Deliverables", "textarea"),
      V("completion_date", "Completion Date", "date"),
      V("fee", "Fee (KES)"),
      V("payment_schedule", "Payment Schedule", "textarea"),
      V("notice_days", "Termination Notice (days)", "text", true, "14"),
    ],
  },
  {
    name: "Partnership Agreement",
    description: "Capital contributions, profit shares, duties and exit rules between partners.",
    category: "Agreements",
    practiceArea: "Business Law",
    icon: "Users",
    color: "#f59e0b",
    tags: ["business"],
    difficulty: "intermediate",
    estimatedMinutes: 8,
    popularity: 74,
    templateContent: `PARTNERSHIP AGREEMENT

Made on {{date}} between:

PARTNER 1: {{partner1_name}} of {{partner1_address}}
PARTNER 2: {{partner2_name}} of {{partner2_address}}

1. NAME AND BUSINESS
The parties carry on business as partners under the name "{{business_name}}" from {{business_address}}, conducting: {{business_activity}}

2. CAPITAL CONTRIBUTIONS
Partner 1 contributes: {{partner1_contribution}}
Partner 2 contributes: {{partner2_contribution}}

3. PROFIT AND LOSS SHARING
Profits and losses are shared: {{profit_sharing_ratio}}.

4. MANAGEMENT
Each partner takes part in management. Expenditure above {{spending_limit}} requires unanimous consent. Partnership payments above {{banking_limit}} require two authorised signatures.

5. BOOKS AND RECORDS
Proper books of account shall be maintained and audited annually.

6. ADMISSION OF NEW PARTNERS
Only by unanimous consent of existing partners.

7. RETIREMENT OR DEATH OF A PARTNER
A retiring or deceased partner's share shall be purchased by the continuing partners at fair value determined by an independent valuer.

8. DISSOLUTION
By mutual agreement, expiry of purpose, or court order.

9. GOVERNING LAW
Laws of Kenya.

SIGNED:
Partner 1: _____________________ Date: _______
Partner 2: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("business_name", "Business Name"),
      V("business_address", "Business Address"),
      V("business_activity", "Nature of Business", "textarea"),
      V("partner1_name", "Partner 1 Name"),
      V("partner1_address", "Partner 1 Address", "textarea"),
      V("partner1_contribution", "Partner 1 Contribution"),
      V("partner2_name", "Partner 2 Name"),
      V("partner2_address", "Partner 2 Address", "textarea"),
      V("partner2_contribution", "Partner 2 Contribution"),
      V("profit_sharing_ratio", "Profit Sharing Ratio", "text", true, "Equally"),
      V("spending_limit", "Spending Limit (KES)", "text", true, "100,000"),
      V("banking_limit", "Banking Limit (KES)", "text", true, "50,000"),
    ],
  },
];
