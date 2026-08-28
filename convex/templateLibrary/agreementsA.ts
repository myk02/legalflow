import { CatalogTemplate, V } from "./types";

export const AGREEMENT_TEMPLATES_A: CatalogTemplate[] = [
  {
    name: "Non-Disclosure Agreement (NDA)",
    description: "Protect confidential information shared between two parties.",
    category: "Agreements",
    practiceArea: "Commercial",
    icon: "ShieldCheck",
    color: "#6366f1",
    tags: ["popular", "business"],
    difficulty: "beginner",
    estimatedMinutes: 5,
    popularity: 98,
    templateContent: `NON-DISCLOSURE AGREEMENT

This Non-Disclosure Agreement ("Agreement") is made on {{date}} between:

DISCLOSING PARTY: {{party1_name}} of {{party1_address}}
RECEIVING PARTY: {{party2_name}} of {{party2_address}}

1. PURPOSE
The parties wish to explore a business relationship concerning: {{purpose}}

2. CONFIDENTIAL INFORMATION
"Confidential Information" means any non-public information disclosed by the Disclosing Party, including but not limited to: {{confidential_info_description}}

3. OBLIGATIONS OF THE RECEIVING PARTY
The Receiving Party shall:
(a) keep the Confidential Information strictly confidential;
(b) use it solely for the Purpose;
(c) not disclose it to any third party without prior written consent;
(d) protect it with at least the same degree of care used for its own confidential information.

4. EXCLUSIONS
This Agreement does not cover information that is or becomes public through no fault of the Receiving Party, was lawfully known before disclosure, or is independently developed.

5. TERM
The obligations under this Agreement continue for {{term_years}} years from the date of disclosure.

6. RETURN OF MATERIALS
Upon written request, the Receiving Party shall return or destroy all Confidential Information and certify destruction in writing.

7. GOVERNING LAW
This Agreement is governed by the laws of Kenya, and the parties submit to the jurisdiction of the Kenyan courts.

SIGNED:
Disclosing Party: _____________________ Date: _______
Receiving Party: _____________________ Date: _______`,
    variables: [
      V("date", "Agreement Date", "date"),
      V("party1_name", "Disclosing Party Name"),
      V("party1_address", "Disclosing Party Address", "textarea"),
      V("party2_name", "Receiving Party Name"),
      V("party2_address", "Receiving Party Address", "textarea"),
      V("purpose", "Purpose of Disclosure", "textarea"),
      V("confidential_info_description", "Scope of Confidential Information", "textarea"),
      V("term_years", "Term (years)", "text", true, "3"),
    ],
  },
  {
    name: "Service Agreement",
    description: "Client services contract covering scope, fees, timelines and liability.",
    category: "Contracts",
    practiceArea: "Commercial",
    icon: "Handshake",
    color: "#0ea5e9",
    tags: ["popular", "business"],
    difficulty: "beginner",
    estimatedMinutes: 6,
    popularity: 95,
    templateContent: `SERVICE AGREEMENT

This Service Agreement ("Agreement") is made on {{date}} between:

SERVICE PROVIDER: {{provider_name}} of {{provider_address}}
CLIENT: {{client_name}} of {{client_address}}

1. SERVICES
The Service Provider shall provide the following services (the "Services"): {{services_description}}

2. TERM AND COMMENCEMENT
The Services commence on {{start_date}} and shall be completed by {{end_date}}, unless extended in writing.

3. FEES AND PAYMENT
(a) The total fee for the Services is {{total_fee}}.
(b) Payment shall be made as follows: {{payment_terms}}.
(c) Late payments attract interest at 2% per month.

4. CLIENT OBLIGATIONS
The Client shall provide timely access to information, personnel and premises reasonably required to perform the Services.

5. INTELLECTUAL PROPERTY
All deliverables created under this Agreement become the property of the Client upon full payment.

6. CONFIDENTIALITY
Each party shall keep the other's confidential information secret during and after this Agreement.

7. LIABILITY
Neither party is liable for indirect or consequential loss. Total liability shall not exceed the fees paid under this Agreement.

8. TERMINATION
Either party may terminate by giving {{notice_days}} days' written notice. Fees for work completed are payable on termination.

9. DISPUTE RESOLUTION AND LAW
Parties shall first attempt amicable resolution, failing which the dispute is referred to mediation in Nairobi. This Agreement is governed by the laws of Kenya.

SIGNED:
Service Provider: _____________________ Date: _______
Client: _____________________ Date: _______`,
    variables: [
      V("date", "Agreement Date", "date"),
      V("provider_name", "Service Provider Name"),
      V("provider_address", "Provider Address", "textarea"),
      V("client_name", "Client Name"),
      V("client_address", "Client Address", "textarea"),
      V("services_description", "Description of Services", "textarea"),
      V("start_date", "Start Date", "date"),
      V("end_date", "End Date", "date"),
      V("total_fee", "Total Fee (KES)"),
      V("payment_terms", "Payment Terms", "textarea"),
      V("notice_days", "Termination Notice (days)", "text", true, "30"),
    ],
  },
];
