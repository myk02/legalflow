import { CatalogTemplate, V } from "./types";

export const AGREEMENT_TEMPLATES_D: CatalogTemplate[] = [
  {
    name: "Agency / Distribution Agreement",
    description: "Appoints an agent or distributor with territory, commission and exclusivity terms.",
    category: "Contracts",
    practiceArea: "Commercial",
    icon: "Globe",
    color: "#f97316",
    tags: ["business"],
    difficulty: "intermediate",
    estimatedMinutes: 7,
    popularity: 52,
    templateContent: `AGENCY AGREEMENT

Made on {{date}} between:

PRINCIPAL: {{principal_name}} of {{principal_address}}
AGENT: {{agent_name}} of {{agent_address}}

1. APPOINTMENT
The Principal appoints the Agent as its {{exclusivity_type}} agent for {{products_services}} in the territory of {{territory}}.

2. DUTIES OF THE AGENT
Promote and sell diligently, keep accurate records, and not deal in competing products without written consent.

3. COMMISSION
The Agent earns {{commission_rate}}% commission on net sales, settled {{commission_settlement}}.

4. TARGETS
Sales targets are agreed in writing each quarter; consistent failure is grounds for termination.

5. BRAND AND GOODWILL
Trademarks are used solely to perform this Agreement; all goodwill accrues to the Principal.

6. TERM AND TERMINATION
Term: {{term}}. Either party may terminate with {{notice_days}} days' written notice, after which the Agent ceases representation and returns all materials.

7. NON-SOLICITATION
For 12 months post-termination, the Agent shall not solicit customers served under this Agreement.

8. GOVERNING LAW
Kenyan law applies; disputes go to arbitration in Nairobi.

SIGNED:
Principal: _____________________ Date: _______
Agent: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("principal_name", "Principal (Company) Name"),
      V("principal_address", "Principal Address"),
      V("agent_name", "Agent Name"),
      V("agent_address", "Agent Address"),
      V("products_services", "Products / Services", "textarea"),
      V("territory", "Territory"),
      V("exclusivity_type", "Exclusive / Non-exclusive", "text", true, "non-exclusive"),
      V("commission_rate", "Commission (%)", "text", true, "10"),
      V("commission_settlement", "Commission Settlement", "text", true, "monthly"),
      V("term", "Term"),
      V("notice_days", "Notice (days)", "text", true, "60"),
    ],
  },
  {
    name: "Memorandum of Understanding (MOU)",
    description: "Records a working understanding between organisations before detailed contracts.",
    category: "Agreements",
    practiceArea: "Commercial",
    icon: "ScrollText",
    color: "#14b8a6",
    tags: ["business"],
    difficulty: "beginner",
    estimatedMinutes: 5,
    popularity: 60,
    templateContent: `MEMORANDUM OF UNDERSTANDING

Made on {{date}} between:

PARTY A: {{party_a_name}} of {{party_a_address}}
PARTY B: {{party_b_name}} of {{party_b_address}}

1. PURPOSE
The parties record their intention to cooperate in: {{purpose}}

2. SCOPE OF COLLABORATION
Areas of collaboration include: {{collaboration_areas}}

3. RESPONSIBILITIES
Party A shall: {{party_a_responsibilities}}
Party B shall: {{party_b_responsibilities}}

4. DURATION
From {{start_date}} to {{end_date}}, unless extended by agreement.

5. STATUS OF THIS MEMORANDUM
{{binding_status}}

6. CONFIDENTIALITY
Each party keeps negotiations and exchanged information confidential.

7. PUBLICITY
Neither party issues press statements without prior written approval of the other.

8. REVIEW
The parties meet every three months to review progress.

SIGNATURES
Party A: _____________________ Name/Title: ____________ Date: _______
Party B: _____________________ Name/Title: ____________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("party_a_name", "Party A Name"),
      V("party_a_address", "Party A Address"),
      V("party_b_name", "Party B Name"),
      V("party_b_address", "Party B Address"),
      V("purpose", "Purpose", "textarea"),
      V("collaboration_areas", "Collaboration Areas", "textarea"),
      V("party_a_responsibilities", "Party A Responsibilities", "textarea"),
      V("party_b_responsibilities", "Party B Responsibilities", "textarea"),
      V("start_date", "Start Date", "date"),
      V("end_date", "End Date", "date"),
      V(
        "binding_status",
        "Binding Status",
        "textarea",
        true,
        "This Memorandum records intentions only and does not create legally binding obligations, except confidentiality clauses which are binding."
      ),
    ],
  },
  {
    name: "Settlement Agreement & Release",
    description: "Resolves a dispute out of court with agreed payment terms and mutual release.",
    category: "Agreements",
    practiceArea: "Civil Litigation",
    icon: "Scale",
    color: "#ef4444",
    tags: ["dispute"],
    difficulty: "intermediate",
    estimatedMinutes: 6,
    popularity: 68,
    templateContent: `SETTLEMENT AGREEMENT AND RELEASE

Made on {{date}} between:

PARTY 1: {{party1_name}} of {{party1_address}}
PARTY 2: {{party2_name}} of {{party2_address}}

RECITALS
A dispute arose concerning: {{dispute_background}}
{{case_reference}}

Without admission of liability, the parties agree:

1. SETTLEMENT TERMS
{{payer_description}} shall pay KES {{settlement_amount}} as follows: {{payment_plan}}.
Each party bears own costs unless otherwise agreed: {{costs_terms}}

2. MUTUAL RELEASE
On full compliance, each party releases the other from all claims, demands and proceedings connected with the dispute described above.

3. WITHDRAWAL OF PROCEEDINGS
{{withdrawal_terms}}

4. CONFIDENTIALITY
{{confidentiality_terms}}

5. NO ADMISSION
Nothing herein constitutes an admission of liability.

6. DEFAULT
Failure to pay when due makes the whole balance immediately payable and revives the original claim.

7. GOVERNING LAW
Laws of Kenya.

SIGNED:
Party 1: _____________________ Date: _______
Party 2: _____________________ Date: _______

IN PRESENCE OF (advocate/witness): _____________________`,
    variables: [
      V("date", "Date", "date"),
      V("party1_name", "Party 1 Name"),
      V("party1_address", "Party 1 Address"),
      V("party2_name", "Party 2 Name"),
      V("party2_address", "Party 2 Address"),
      V("dispute_background", "Background of Dispute", "textarea"),
      V("case_reference", "Case Reference (if any)", "text", false),
      V("payer_description", "Who Pays", "text", true, "Party 2"),
      V("settlement_amount", "Settlement Amount (KES)"),
      V("payment_plan", "Payment Plan", "textarea"),
      V("costs_terms", "Costs Terms", "text", false, "each party bears own costs"),
      V("withdrawal_terms", "Withdrawal Terms", "textarea"),
      V("confidentiality_terms", "Confidentiality Terms", "textarea"),
    ],
  },
];
