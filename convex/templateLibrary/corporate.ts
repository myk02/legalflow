import { CatalogTemplate, V } from "./types";

export const CORPORATE_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Board Resolution (Companies Act 2015)",
    description: "Directors' resolution recording corporate approvals with statutory recitals.",
    category: "Corporate",
    practiceArea: "Corporate Law",
    icon: "Building",
    color: "#334155",
    tags: ["corporate"],
    difficulty: "intermediate",
    estimatedMinutes: 5,
    popularity: 71,
    templateContent: `{{company_name}} (the "Company")
Company Registration No.: {{reg_number}}
Registered Office: {{registered_office}}

MINUTES OF THE MEETING OF THE BOARD OF DIRECTORS HELD ON {{meeting_date}} AT {{meeting_venue}}

PRESENT:
{{directors_present}}

IN ATTENDANCE: {{attendees}}
CHAIRPERSON: {{chairperson}}

QUORUM was confirmed per the Company's Articles of Association.

The Chairperson tabled the following matter for consideration: {{matter_description}}

IT WAS RESOLVED THAT:

{{resolution_text}}

FURTHER RESOLVED THAT any Director be and is hereby authorised to sign, execute and deliver all documents and do all acts necessary to give effect to this Resolution.

CERTIFICATION
These minutes were confirmed accurate and recorded pursuant to sections 240–243 of the Companies Act, No. 17 of 2015, and entered in the Company's minute book.

CONFIRMED as a true record:

Chairperson: _____________________ Date: _______
Secretary/Director: _____________________ Date: _______`,
    variables: [
      V("company_name", "Company Name"),
      V("reg_number", "Registration Number"),
      V("registered_office", "Registered Office"),
      V("meeting_date", "Meeting Date", "date"),
      V("meeting_venue", "Meeting Venue"),
      V("directors_present", "Directors Present", "textarea"),
      V("attendees", "Others In Attendance", "text", false),
      V("chairperson", "Chairperson"),
      V("matter_description", "Matter Considered", "textarea"),
      V("resolution_text", "Resolution Text", "textarea"),
    ],
  },
  {
    name: "Share Transfer Instrument",
    description: "Transfers shares between parties with consideration and board acceptance.",
    category: "Corporate",
    practiceArea: "Corporate Law",
    icon: "Repeat",
    color: "#475569",
    tags: ["corporate"],
    difficulty: "advanced",
    estimatedMinutes: 6,
    popularity: 49,
    templateContent: `INSTRUMENT OF TRANSFER OF SHARES
(Pursuant to the Companies Act, No. 17 of 2015 and the Company's Articles)

COMPANY: {{company_name}} (Reg. No.: {{reg_number}})

TRANSFEROR: {{transferor_name}}, ID/PIN: {{transferor_id}}
TRANSFEREE: {{transferee_name}}, ID/PIN: {{transferee_id}}

1. THE SHARES
The Transferor transfers to the Transferee the shares in the class {{share_class}} evidenced by certificate {{certificate_number}}, being {{percentage_held}} of the issued share capital.

2. CONSIDERATION
Transfer consideration: {{consideration}}, receipt whereof the Transferor acknowledges.

3. WARRANTIES
The Transferor warrants full title free of encumbrances and compliance with pre-emption/pre-approval requirements in the Articles.

4. EFFECTIVE DATE
Effective {{effective_date}}, whereupon the Transferee is entered in the Register of Members and entitled to dividends declared thereafter.

5. STAMP DUTY
Payable per applicable Finance Act rates; borne by {{stamp_duty_bearer}}

EXECUTION
Transferor: _____________________ Date: _______
Transferee: _____________________ Date: _______

DIRECTORS' ACCEPTANCE (BOARD)
We accept this transfer and authorise entry in the Register:
Director: _____________________ Date: _______
Director/Secretary: _____________________ Date: _______`,
    variables: [
      V("company_name", "Company Name"),
      V("reg_number", "Reg. Number"),
      V("transferor_name", "Transferor Name"),
      V("transferor_id", "Transferor ID/PIN"),
      V("transferee_name", "Transferee Name"),
      V("transferee_id", "Transferee ID/PIN"),
      V("share_class", "Share Class & Count"),
      V("certificate_number", "Certificate Number"),
      V("percentage_held", "% of Share Capital"),
      V("consideration", "Consideration (KES/terms)"),
      V("effective_date", "Effective Date", "date"),
      V("stamp_duty_bearer", "Stamp Duty Borne By", "text", true, "the Transferee"),
    ],
  },
  {
    name: "IP Assignment Agreement",
    description: "Assigns intellectual property (works, code, brand) fully to a company or buyer.",
    category: "Corporate",
    practiceArea: "Intellectual Property",
    icon: "Copyright",
    color: "#9333ea",
    tags: ["ip"],
    difficulty: "intermediate",
    estimatedMinutes: 5,
    popularity: 54,
    templateContent: `INTELLECTUAL PROPERTY ASSIGNMENT AGREEMENT

Made on {{date}} between:

ASSIGNOR: {{assignor_name}} of {{assignor_address}}
ASSIGNEE: {{assignee_name}} of {{assignee_address}}

1. ASSIGNMENT
The Assignor irrevocably assigns to the Assignee absolutely all right, title and interest in the following intellectual property: {{ip_description}}
including copyright (Copyright Act, 2001), trade marks, designs, trade secrets and all renewals worldwide, together with the right to sue for past infringement.

2. CONSIDERATION AND EFFECT
Consideration: KES {{consideration}}, receipt acknowledged. The assignment takes effect on {{effective_date}}.

3. MORAL RIGHTS
To the extent permitted by law, the Assignor waives moral rights and consents to modification and use without attribution.

4. FURTHER ASSURANCE
The Assignor will execute all documents needed to perfect vesting, including registrar filings.

5. WARRANTY OF TITLE
The Assignor warrants sole authorship/ownership and that the IP infringes no third-party rights. Clauses 3-5 survive indefinitely.

SIGNED:
Assignor: _____________________ Date: _______
Assignee: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("assignor_name", "Assignor Name"),
      V("assignor_address", "Assignor Address"),
      V("assignee_name", "Assignee Name"),
      V("assignee_address", "Assignee Address"),
      V("ip_description", "IP Being Assigned", "textarea"),
      V("consideration", "Consideration (KES)"),
      V("effective_date", "Effective Date", "date"),
    ],
  },
];
