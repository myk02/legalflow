import { CatalogTemplate, V } from "./types";

export const AGREEMENT_TEMPLATES_C: CatalogTemplate[] = [
  {
    name: "Loan Agreement",
    description: "Principal, interest, repayment schedule, default and security for a loan.",
    category: "Contracts",
    practiceArea: "Financial Services",
    icon: "Landmark",
    color: "#10b981",
    tags: ["finance"],
    difficulty: "intermediate",
    estimatedMinutes: 7,
    popularity: 70,
    templateContent: `LOAN AGREEMENT

Made on {{date}} between:

LENDER: {{lender_name}} of {{lender_address}}
BORROWER: {{borrower_name}} of {{borrower_address}} (ID/Reg. No.: {{borrower_id}})

1. LOAN AMOUNT
The Lender lends the Borrower Kenya Shillings {{loan_amount}} ({{loan_amount_words}}).

2. PURPOSE
The loan is advanced for: {{loan_purpose}}

3. INTEREST
Interest accrues at {{interest_rate}}% per annum on the outstanding balance.

4. REPAYMENT
Repayment terms: {{repayment_terms}}, commencing {{first_payment_date}} and completing by {{final_payment_date}}.

5. SECURITY
{{security_terms}}

6. DEFAULT
If any instalment is unpaid for 14 days after written demand, the entire outstanding amount becomes immediately due with interest at 2% per month on arrears.

7. EARLY REPAYMENT
Permitted in whole or part without penalty.

8. DISPUTES AND LAW
Mediation/arbitration in Nairobi first; otherwise Kenyan courts. Governed by the laws of Kenya.

SIGNED:
Lender: _____________________ Date: _______
Borrower: _____________________ Date: _______

WITNESS: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("lender_name", "Lender Name"),
      V("lender_address", "Lender Address", "textarea"),
      V("borrower_name", "Borrower Name"),
      V("borrower_address", "Borrower Address", "textarea"),
      V("borrower_id", "Borrower ID/Reg No."),
      V("loan_amount", "Loan Amount (KES figures)"),
      V("loan_amount_words", "Loan Amount (words)"),
      V("loan_purpose", "Purpose of Loan", "textarea"),
      V("interest_rate", "Interest Rate (% p.a.)", "text", true, "12"),
      V("repayment_terms", "Repayment Terms", "textarea"),
      V("first_payment_date", "First Payment Date", "date"),
      V("final_payment_date", "Final Payment Date", "date"),
      V("security_terms", "Security Terms", "textarea"),
    ],
  },
  {
    name: "Guarantor Undertaking",
    description: "Personal guarantee securing another person's debt or obligation.",
    category: "Contracts",
    practiceArea: "Financial Services",
    icon: "FileSignature",
    color: "#0ea5e9",
    tags: ["finance"],
    difficulty: "beginner",
    estimatedMinutes: 4,
    popularity: 55,
    templateContent: `GUARANTOR UNDERTAKING

Made on {{date}} between:

CREDITOR: {{creditor_name}} of {{creditor_address}}
PRINCIPAL DEBTOR: {{debtor_name}} of {{debtor_address}}
GUARANTOR: {{guarantor_name}} of {{guarantor_address}} (ID No.: {{guarantor_id}}, Phone: {{guarantor_phone}})

1. GUARANTEE
In consideration of the Creditor advancing credit/facilities to the Principal Debtor, the Guarantor irrevocably and unconditionally guarantees payment and performance of all obligations of the Principal Debtor up to a maximum of KES {{guaranteed_amount}}.

2. NATURE OF OBLIGATION
The guaranteed obligation arises from: {{obligation_description}}

3. CONTINUING GUARANTEE
A continuing guarantee extending to the whole balance outstanding from time to time until discharged in full.

4. DEMAND
The Guarantor shall pay within 14 days of written demand, without requiring the Creditor first to pursue the Principal Debtor.

5. SUBROGATION
On payment, the Guarantor steps into the rights of the Creditor against the Principal Debtor.

Guarantor: _____________________ ID No.: _______ Date: _______
Witness: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("creditor_name", "Creditor Name"),
      V("creditor_address", "Creditor Address"),
      V("debtor_name", "Principal Debtor Name"),
      V("debtor_address", "Debtor Address"),
      V("guarantor_name", "Guarantor Name"),
      V("guarantor_address", "Guarantor Address"),
      V("guarantor_id", "Guarantor ID Number"),
      V("guarantor_phone", "Guarantor Phone"),
      V("guaranteed_amount", "Guaranteed Amount (KES)"),
      V("obligation_description", "Obligation Being Guaranteed", "textarea"),
    ],
  },
];
