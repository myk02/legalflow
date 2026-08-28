import { CatalogTemplate, V } from "./types";

export const ESTATE_TEMPLATES: CatalogTemplate[] = [
  {
    name: "Last Will and Testament",
    description: "Simple valid will: executor appointment, beneficiaries and asset distribution.",
    category: "Estate & Family",
    practiceArea: "Succession",
    icon: "Feather",
    color: "#7c2d12",
    tags: ["personal"],
    difficulty: "intermediate",
    estimatedMinutes: 8,
    popularity: 65,
    templateContent: `LAST WILL AND TESTAMENT
(Law of Succession Act, Cap 160)

I, {{testator_name}}, ID No. {{testator_id}}, of P.O. Box {{po_box}}, {{town}}, being of sound mind and disposing memory, do hereby make this my last Will, revoking all previous wills and codicils.

1. APPOINTMENT OF EXECUTOR
I appoint {{executor_name}}, ID No. {{executor_id}}, as sole Executor and Administrator of my estate.

2. REVOCATION ON MARRIAGE
I confirm that this Will is made in contemplation of my current marital status: {{marital_status}}

3. BENEFICIARIES AND DISTRIBUTION
I give my estate as follows:
{{distribution_instructions}}

4. SPECIFIC GIFTS
{{specific_gifts}}

5. RESIDUE
The residue of my estate (both movable and immovable) shall devolve to the beneficiaries named in clause 3 in the shares stated there.

6. GUARDIANSHIP
If I die leaving minor children, I appoint {{guardian_name}} as their guardian.

7. ATTESTATION
This Will is signed by me in the joint presence of two witnesses present at the same time, who attest in my presence.

SIGNED by the Testator:
_____________________
{{testator_name}} — Date: _______

WITNESSES (both present together):
Witness 1: ______________ Name: {{witness1_name}} ID: __________ Date: _______
Witness 2: ______________ Name: {{witness2_name}} ID: __________ Date: _______`,
    variables: [
      V("testator_name", "Testator Name"),
      V("testator_id", "Testator ID Number"),
      V("po_box", "P.O. Box"),
      V("town", "Town"),
      V("executor_name", "Executor Name"),
      V("executor_id", "Executor ID Number"),
      V("marital_status", "Marital Status"),
      V("distribution_instructions", "Distribution Instructions", "textarea"),
      V("specific_gifts", "Specific Gifts", "textarea", false),
      V("guardian_name", "Guardian for Minors"),
      V("witness1_name", "Witness 1 Name"),
      V("witness2_name", "Witness 2 Name"),
    ],
  },
  {
    name: "Power of Attorney",
    description: "General or specific authority to another person to act on your behalf.",
    category: "Estate & Family",
    practiceArea: "Estate Planning",
    icon: "PenLine",
    color: "#9a3412",
    tags: ["personal"],
    difficulty: "intermediate",
    estimatedMinutes: 5,
    popularity: 61,
    templateContent: `POWER OF ATTORNEY
(Powers of Attorney Act, Cap 33)

I, {{principal_name}}, ID No. {{principal_id}}, of P.O. Box {{principal_po_box}}, {{principal_town}} (the "Donor"), hereby appoint:

ATTORNEY: {{attorney_name}}, ID No. {{attorney_id}}, of {{attorney_address}}

as my lawful attorney to do, execute and perform all or any of the following acts, deeds and things in my name and on my behalf:

{{powers_description}}

DURATION AND EFFECT
This Power of Attorney takes effect on {{effective_date}} and {{duration_terms}}

{{limitations_paragraph}}

The Donor accepts notice that this instrument may be registered at the Registry of Documents where required.

DONOR
_____________________
{{principal_name}} — Date: _______

ACCEPTED BY ATTORNEY
_____________________
{{attorney_name}} — Date: _______

WITNESS
_____________________
Name: {{witness_name}}   Date: _______`,
    variables: [
      V("principal_name", "Donor (Principal) Name"),
      V("principal_id", "Donor ID Number"),
      V("principal_po_box", "Donor P.O. Box"),
      V("principal_town", "Donor Town"),
      V("attorney_name", "Attorney Name"),
      V("attorney_id", "Attorney ID Number"),
      V("attorney_address", "Attorney Address"),
      V("powers_description", "Powers Granted", "textarea"),
      V("effective_date", "Effective Date", "date"),
      V(
        "duration_terms",
        "Duration Terms",
        "textarea",
        true,
        "remains in force until revoked by me in writing."
      ),
      V("limitations_paragraph", "Limitations (if any)", "textarea", false),
      V("witness_name", "Witness Name"),
    ],
  },
];
