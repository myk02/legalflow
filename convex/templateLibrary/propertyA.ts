import { CatalogTemplate, V } from "./types";

export const PROPERTY_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Residential Tenancy Agreement",
    description: "Landlord-tenant agreement for a house or apartment: rent, deposit, repairs, exit.",
    category: "Property & Tenancy",
    practiceArea: "Real Estate",
    icon: "Home",
    color: "#d97706",
    tags: ["popular", "property"],
    difficulty: "beginner",
    estimatedMinutes: 6,
    popularity: 92,
    templateContent: `RESIDENTIAL TENANCY AGREEMENT

Made on {{date}} between:

LANDLORD: {{landlord_name}} of {{landlord_address}} (Phone: {{landlord_phone}})
TENANT: {{tenant_name}}, ID No. {{tenant_id}}, of {{tenant_address}} (Phone: {{tenant_phone}})

1. PREMISES
The dwelling at: {{premises_description}}

2. TENANCY TYPE AND TERM
{{tenancy_type}} tenancy commencing {{start_date}}.

3. RENT
Monthly rent: KES {{monthly_rent}}, payable in advance on or before the {{rent_due_day}}th day of each month to {{payment_details}}.

4. DEPOSIT
A deposit of KES {{deposit_amount}} is held against damage and unpaid rent (not the last month's rent) and refunded within 30 days of vacating, less lawful deductions with itemised accounting.

5. UTILITIES
Tenant pays: {{utilities_tenant}}. Landlord pays land rates and structural insurance.

6. USE AND OCCUPATION
Residential use only by the Tenant and household; subletting requires written consent.

7. REPAIRS
The Tenant keeps interiors clean and fixtures in good order; the Landlord maintains structure, roof and main installations.

8. ACCESS
Landlord gives at least 24 hours' notice for inspection/repair except emergencies.

9. QUIET ENJOYMENT
The Tenant enjoys quiet possession while rent is paid and covenants observed.

10. TERMINATION
{{termination_notice}} written notice by either side ends this periodic tenancy in line with applicable landlord-and-tenant law.

11. GOVERNING LAW
Laws of Kenya, including applicable rent-restriction legislation for residential premises.

SIGNED:
Landlord: _____________________ Date: _______
Tenant: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("landlord_name", "Landlord Name"),
      V("landlord_address", "Landlord Address"),
      V("landlord_phone", "Landlord Phone"),
      V("tenant_name", "Tenant Name"),
      V("tenant_id", "Tenant ID Number"),
      V("tenant_address", "Tenant Address"),
      V("tenant_phone", "Tenant Phone"),
      V("premises_description", "Premises Description", "textarea"),
      V("tenancy_type", "Tenancy Type", "text", true, "Monthly periodic"),
      V("start_date", "Commencement Date", "date"),
      V("monthly_rent", "Monthly Rent (KES)"),
      V("rent_due_day", "Rent Due Day", "text", true, "5"),
      V("payment_details", "Payment Details"),
      V("deposit_amount", "Deposit (KES)"),
      V("utilities_tenant", "Utilities Paid by Tenant"),
      V("termination_notice", "Termination Notice", "text", true, "One month"),
    ],
  },
];
