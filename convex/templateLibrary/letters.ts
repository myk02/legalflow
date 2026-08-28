import { CatalogTemplate, V } from "./types";

export const LETTER_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Demand Letter for Payment",
    description: "Final demand for an unpaid invoice/debt before legal action, with interest and costs.",
    category: "Letters",
    practiceArea: "Debt Recovery",
    icon: "AlertCircle",
    color: "#e11d48",
    tags: ["popular", "collections"],
    difficulty: "beginner",
    estimatedMinutes: 4,
    popularity: 94,
    templateContent: `{{date}}

{{recipient_name}}
{{recipient_address}}

DELIVERY: Hand-delivered / Registered Post / Email

Dear {{recipient_name}},

RE: FINAL DEMAND FOR PAYMENT — {{reference_description}}

Demand is hereby made for payment of the sum of KES {{amount_due}}, being monies due and owing since {{due_date}} in respect of {{debt_narrative}}.

Unless the full sum is received within {{deadline_days}} days of the date of this letter, we have firm instructions to institute legal proceedings against you WITHOUT FURTHER REFERENCE, in which event you will further be liable for:

1. Interest on the said sum at {{interest_rate}}% per month from {{due_date}} until payment in full;
2. Costs of these proceedings on advocate-client scale;
3. Any other relief the Honourable Court deems fit.

Without prejudice to the foregoing, if you dispute this demand, put your dispute in writing to the undersigned within the same period, failing which the debt is deemed undisputed.

Payment particulars: {{payment_details}}

Govern yourself accordingly.

Yours faithfully,

_____________________
{{sender_name}}, {{sender_title}}
For: {{firm_or_company_name}}
Contact: {{sender_contact}}`,
    variables: [
      V("date", "Letter Date", "date"),
      V("recipient_name", "Recipient Name"),
      V("recipient_address", "Recipient Address", "textarea"),
      V("reference_description", "Subject Reference"),
      V("amount_due", "Amount Due (KES)"),
      V("due_date", "Due Since", "date"),
      V("debt_narrative", "Debt Narrative", "textarea"),
      V("deadline_days", "Response Window (days)", "text", true, "7"),
      V("interest_rate", "Interest (% per month)", "text", true, "2"),
      V("payment_details", "Payment Details"),
      V("sender_name", "Sender Name"),
      V("sender_title", "Sender Title"),
      V("firm_or_company_name", "Firm/Company"),
      V("sender_contact", "Contact"),
    ],
  },
  {
    name: "Cease and Desist Letter",
    description: "Stops infringement, defamation, harassment or brand misuse before suit.",
    category: "Letters",
    practiceArea: "Intellectual Property",
    icon: "OctagonX",
    color: "#be123c",
    tags: [],
    difficulty: "intermediate",
    estimatedMinutes: 4,
    popularity: 62,
    templateContent: `{{date}}

{{recipient_name}}
{{recipient_address}}

DELIVERY: Registered post, courier and email

Dear {{recipient_name}},

RE: CEASE AND DESIST — {{subject_matter}}

We act for our client, {{client_name}} (the "Rights Holder").

It has come to our client's attention that you have been engaged in the following conduct: {{offending_conduct}}

Such conduct violates our client's rights, namely: {{rights_violated}}

DEMANDS
You are required, within {{deadline_days}} days of the date hereof, to:

1. IMMEDIATELY CEASE AND DESIST from the said conduct;
2. {{removal_demand}}
3. Provide a WRITTEN UNDERTAKING never to repeat the conduct;
4. Deliver up or destroy offending materials in your control;
5. Meet our client's costs of this matter presently assessed at KES {{costs_claimed}}.

FAILURE TO COMPLY
Should you fail to remedy within the stipulated period, instructions are to commence legal proceedings forthwith for injunction, damages/account of profits and costs — without further reference to you.

This letter is issued without prejudice to our client's rights, all of which are expressly reserved.

Yours faithfully,

_____________________
{{advocate_name}}
Advocate of the High Court of Kenya
{{law_firm_name}}`,
    variables: [
      V("date", "Letter Date", "date"),
      V("recipient_name", "Recipient Name"),
      V("recipient_address", "Recipient Address", "textarea"),
      V("subject_matter", "Subject Line"),
      V("client_name", "Rights Holder / Client"),
      V("offending_conduct", "Offending Conduct", "textarea"),
      V("rights_violated", "Rights Violated", "textarea"),
      V("deadline_days", "Compliance Window (days)", "text", true, "7"),
      V(
        "removal_demand",
        "Removal/Takedown Demand",
        "text",
        true,
        "Remove all offending content and materials from circulation"
      ),
      V("costs_claimed", "Costs Claimed (KES)", "text", false),
      V("advocate_name", "Advocate Name"),
      V("law_firm_name", "Law Firm Name"),
    ],
  },
  {
    name: "Client Engagement Letter (Retainer)",
    description: "Opens the lawyer-client relationship: scope, fees, duties and terms.",
    category: "Letters",
    practiceArea: "Legal Practice",
    icon: "MailOpen",
    color: "#0f766e",
    tags: ["practice"],
    difficulty: "beginner",
    estimatedMinutes: 5,
    popularity: 73,
    templateContent: `{{date}}

{{client_name}}
{{client_address}}

Dear {{client_name}},

RE: ENGAGEMENT AS ADVOCATES — {{matter_reference}}

Thank you for instructing our firm. We confirm our engagement on the following terms:

1. SCOPE OF WORK
Professional services to be provided: {{scope_of_services}}
This engagement is limited to that scope; other matters require separate instruction.

2. FEES AND BILLING
Fees: {{fee_structure}} (exclusive of VAT and disbursements). Billing cycle: {{billing_cycle}}; invoices payable within {{payment_days}} days.

3. RETAINER
An initial retainer of KES {{retainer_amount}} is deposited into our clients' account, applied against final invoices and refunded if unused.

4. YOUR RESPONSIBILITIES
Truthful instructions and timely documents; attendance as scheduled; current contact details.

5. OUR RESPONSIBILITIES
Due skill and care; confidentiality under the Advocates Act and LSK Rules; updates on material developments.

6. TERMINATION
You may end the engagement anytime in writing; we may cease acting for good reason with reasonable notice and proper handover. Fees earned remain payable.

7. FILE RETENTION
Files retained for {{file_retention_years}} years post-matter unless collected earlier.

Kindly countersign below to confirm acceptance.

Yours sincerely,

_____________________
{{advocate_name}}
For: {{firm_name}}

ACCEPTED:
Client: _____________________ Date: _______`,
    variables: [
      V("date", "Letter Date", "date"),
      V("client_name", "Client Name"),
      V("client_address", "Client Address"),
      V("matter_reference", "Matter Reference"),
      V("scope_of_services", "Scope of Services", "textarea"),
      V("fee_structure", "Fee Structure", "textarea"),
      V("billing_cycle", "Billing Cycle", "text", true, "monthly"),
      V("payment_days", "Invoice Days", "text", true, "30"),
      V("retainer_amount", "Initial Retainer (KES)", "text", true, "50,000"),
      V("file_retention_years", "File Retention (years)", "text", true, "7"),
      V("advocate_name", "Advocate Name"),
      V("firm_name", "Firm Name"),
    ],
  },
];
