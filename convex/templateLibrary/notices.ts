import { CatalogTemplate, V } from "./types";

export const NOTICE_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Notice to Vacate (Tenant)",
    description: "Tenant's formal notice ending a periodic tenancy cleanly.",
    category: "Letters",
    practiceArea: "Real Estate",
    icon: "LogOut",
    color: "#ea580c",
    tags: ["property"],
    difficulty: "beginner",
    estimatedMinutes: 3,
    popularity: 50,
    templateContent: `{{date}}

{{landlord_name}}
{{landlord_address}}

DELIVERY: By hand and email/post

Dear {{landlord_name}},

RE: NOTICE TO VACATE — {{premises_address}}

I hereby give {{notice_period}} written notice terminating my tenancy of the above premises effective {{vacate_date}}, in line with our tenancy agreement.

I will:
1. Pay all rent up to and including {{vacate_date}};
2. Leave the premises clean and in good repair, fair wear and tear excepted;
3. Allow inspections/viewings at reasonable times on 24 hours' notice;
4. Return all keys and access devices on the vacate date.

Please acknowledge this notice and advise a convenient date for the joint inspection and refund of my deposit of KES {{deposit_amount}} to the address below.

Forwarding address: {{forwarding_address}}
Contact: {{tenant_phone}}

Yours faithfully,

_____________________
{{tenant_name}}`,
    variables: [
      V("date", "Notice Date", "date"),
      V("landlord_name", "Landlord Name"),
      V("landlord_address", "Landlord Address"),
      V("premises_address", "Premises Address", "textarea"),
      V("notice_period", "Notice Period", "text", true, "one month"),
      V("vacate_date", "Vacate Date", "date"),
      V("deposit_amount", "Deposit Held (KES)"),
      V("forwarding_address", "Forwarding Address", "textarea"),
      V("tenant_phone", "Tenant Phone"),
      V("tenant_name", "Tenant Name"),
    ],
  },
  {
    name: "Rent Demand Notice (Landlord)",
    description: "Firm landlord demand for rent arrears with warning before recovery action.",
    category: "Letters",
    practiceArea: "Real Estate",
    icon: "BellRing",
    color: "#b91c1c",
    tags: ["property"],
    difficulty: "beginner",
    estimatedMinutes: 3,
    popularity: 57,
    templateContent: `{{date}}

{{tenant_name}}
{{premises_address}}

DELIVERY: By hand / registered post / email

Dear {{tenant_name}},

RE: DEMAND FOR RENT ARREARS — {{premises_address}}

Despite repeated reminders, rent remains unpaid as follows:
• Period owed: {{arrears_period}}
• Arrears due: KES {{arrears_amount}}
TOTAL NOW DUE: KES {{total_due}}

TAKE NOTICE that unless FULL payment is received within {{deadline_days}} days of this notice:
1. All remedies under your tenancy agreement and applicable landlord-and-tenant law will be exercised, including termination and recovery of possession;
2. Legal costs of enforcement, presently estimated at KES {{legal_costs}}, shall additionally fall due;
3. Your deposit stands applied against the debt and lawful deductions.

Payment should be made to {{payment_details}}, with proof shared to {{landlord_contact}}.

A written proposal for a structured payment plan must reach me within the same period.

Yours faithfully,

_____________________
{{landlord_name}} (Landlord / Authorised Agent)`,
    variables: [
      V("date", "Notice Date", "date"),
      V("tenant_name", "Tenant Name"),
      V("premises_address", "Premises Address", "textarea"),
      V("arrears_period", "Arrears Period"),
      V("arrears_amount", "Arrears (KES)"),
      V("total_due", "Total Due (KES)"),
      V("deadline_days", "Deadline (days)", "text", true, "14"),
      V("legal_costs", "Estimated Legal Costs (KES)", "text", false),
      V("payment_details", "Payment Details"),
      V("landlord_contact", "Landlord Contact"),
      V("landlord_name", "Landlord Name"),
    ],
  },
];
