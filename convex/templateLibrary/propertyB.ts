import { CatalogTemplate, V } from "./types";

export const PROPERTY_TEMPLATES_B: CatalogTemplate[] = [
  {
    name: "Commercial Lease Agreement",
    description: "Shop/office lease with user clause, service charge and fit-out terms.",
    category: "Property & Tenancy",
    practiceArea: "Real Estate",
    icon: "Building2",
    color: "#ca8a04",
    tags: ["property"],
    difficulty: "intermediate",
    estimatedMinutes: 8,
    popularity: 76,
    templateContent: `COMMERCIAL LEASE AGREEMENT

Made on {{date}} between:

LANDLORD: {{landlord_name}} of {{landlord_address}}
TENANT: {{tenant_business_name}}, Reg. No. {{tenant_reg_no}}, of {{tenant_address}}

1. DEMISED PREMISES
The premises known as {{premises_description}}, with common-parts access and parking ({{parking_bays}} bay(s)).

2. TERM
From {{start_date}} for {{lease_term}}, subject to: {{renewal_terms}}

3. USER
Permitted user: {{permitted_user}}. Change requires the Landlord's prior written consent.

4. RENT
KES {{annual_rent}} per annum, payable {{payment_frequency}} in advance, exclusive of VAT. Rent review: {{rent_review_terms}}

5. SERVICE CHARGE
Tenant contributes KES {{service_charge}} {{service_charge_frequency}} toward security, cleaning, waste and common utilities, accounted annually.

6. DEPOSIT
{{deposit_months}} months' rent held as deposit, refundable after expiry less lawful deductions.

7. TENANT COVENANTS
(a) pay rent and outgoings when due;
(b) keep the interior in good repair;
(c) comply with county licences, fire and occupational safety laws;
(d) insure own contents and public liability;
(e) no assignment/subletting without consent, not to be unreasonably withheld;
(f) hand back on expiry per landlord's schedule.

8. LANDLORD COVENANTS
Insure the structure; maintain roof, structure and common parts; quiet enjoyment absent breach.

9. FORFEITURE
The Lease forfeits if rent is 21 days in arrears (formal demand given) or on persistent uncured breach.

10. GOVERNING LAW
Laws of Kenya (Land Act 2012; Land Registration Act 2012).

SIGNED:
Landlord: _____________________ Date: _______
Tenant (Director/Authorised): _____________________ Date: _______
Witness: _____________________`,
    variables: [
      V("date", "Date", "date"),
      V("landlord_name", "Landlord Name"),
      V("landlord_address", "Landlord Address"),
      V("tenant_business_name", "Tenant Business Name"),
      V("tenant_reg_no", "Tenant Registration Number"),
      V("tenant_address", "Tenant Address"),
      V("premises_description", "Premises Description", "textarea"),
      V("parking_bays", "Parking Bays", "text", true, "1"),
      V("start_date", "Lease Start", "date"),
      V("lease_term", "Lease Term"),
      V("renewal_terms", "Break/Renewal Terms", "textarea"),
      V("permitted_user", "Permitted User"),
      V("annual_rent", "Annual Rent (KES)"),
      V("payment_frequency", "Payment Frequency", "text", true, "monthly"),
      V("rent_review_terms", "Rent Review Terms", "textarea"),
      V("service_charge", "Service Charge (KES)"),
      V("service_charge_frequency", "SC Frequency", "text", true, "monthly"),
      V("deposit_months", "Deposit (months)", "text", true, "2"),
    ],
  },
];
