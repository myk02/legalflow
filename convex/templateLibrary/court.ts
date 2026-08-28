import { CatalogTemplate, V } from "./types";

export const COURT_TEMPLATES: CatalogTemplate[] = [
  {
    name: "General Affidavit",
    description: "Sworn statement of facts for courts, banks, registries and official use.",
    category: "Court Documents",
    practiceArea: "Civil Litigation",
    icon: "FileCheck",
    color: "#4338ca",
    tags: ["popular"],
    difficulty: "beginner",
    estimatedMinutes: 4,
    popularity: 88,
    templateContent: `REPUBLIC OF KENYA

AFFIDAVIT

I, {{deponent_name}}, of P.O. Box {{po_box}}, {{town}}, do hereby make oath and solemnly affirm as follows:

1. THAT I am an adult of sound mind and competent to swear this Affidavit.

2. THAT: {{fact_statement_1}}

3. THAT: {{fact_statement_2}}

4. THAT what is deponed to hereinabove is true to the best of my knowledge, information and belief.

SWORN at {{place_sworn}} by the said

DEPONENT
_____________________
{{deponent_name}}

BEFORE ME:
COMMISSIONER FOR OATHS
_____________________
Name: {{commissioner_name}}
P.O. Box {{commissioner_po_box}}

Drawn & Filed by:
{{drawing_advocate}}`,
    variables: [
      V("deponent_name", "Deponent Name"),
      V("po_box", "P.O. Box"),
      V("town", "Town"),
      V("fact_statement_1", "Fact Statement 1", "textarea"),
      V("fact_statement_2", "Fact Statement 2", "textarea"),
      V("place_sworn", "Place Sworn"),
      V("commissioner_name", "Commissioner for Oaths Name", "text", false),
      V("commissioner_po_box", "Commissioner P.O. Box", "text", false),
      V("drawing_advocate", "Drawn & Filed By", "text", false),
    ],
  },
  {
    name: "Witness Statement",
    description: "Structured witness testimony for civil proceedings.",
    category: "Court Documents",
    practiceArea: "Civil Litigation",
    icon: "UserRoundSearch",
    color: "#4f46e5",
    tags: [],
    difficulty: "intermediate",
    estimatedMinutes: 6,
    popularity: 51,
    templateContent: `REPUBLIC OF KENYA
IN THE {{court_name}} AT {{court_town}}
CIVIL DIVISION

CIVIL SUIT NO. {{suit_number}}

{{plaintiff_name}}..............................................PLAINTIFF
VERSUS
{{defendant_name}}.............................................DEFENDANT

WITNESS STATEMENT OF {{witness_name}} ({{witness_role}})

I, {{witness_name}}, of P.O. Box {{witness_po_box}}, {{witness_town}}, do hereby state as follows:

1. I am the {{witness_role}} herein and competent to make this statement.

2. I know the parties as follows: {{relationship_to_parties}}

3. On or about {{incident_date}}, the following occurred: {{narrative_part_1}}

4. Further particulars: {{narrative_part_2}}

5. As a result of the foregoing: {{effect_and_loss}}

6. Documents relied upon are annexed and marked accordingly.

7. I make this statement in support of the Plaintiff's case, believing its contents to be true.

WITNESS
_____________________
{{witness_name}}
ID No.: {{witness_id}}   Date: {{statement_date}}

DRAWN & FILED BY:
{{advocate_firm}}`,
    variables: [
      V("court_name", "Court Name"),
      V("court_town", "Court Town"),
      V("suit_number", "Suit Number"),
      V("plaintiff_name", "Plaintiff"),
      V("defendant_name", "Defendant"),
      V("witness_name", "Witness Name"),
      V("witness_role", "Role (e.g. Plaintiff/Eyewitness)"),
      V("witness_po_box", "Witness P.O. Box"),
      V("witness_town", "Witness Town"),
      V("relationship_to_parties", "Knowledge of Parties"),
      V("incident_date", "Incident Date", "date"),
      V("narrative_part_1", "Narrative — Part 1", "textarea"),
      V("narrative_part_2", "Narrative — Part 2", "textarea"),
      V("effect_and_loss", "Effect / Loss Suffered", "textarea"),
      V("witness_id", "Witness ID Number"),
      V("statement_date", "Statement Date", "date"),
      V("advocate_firm", "Drawn & Filed By", "text", false),
    ],
  },
];
