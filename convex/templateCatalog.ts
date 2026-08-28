/**
 * Standard template catalog.
 *
 * A curated library of commonly requested legal documents, grounded in
 * Kenyan statutes (Employment Act 2007, Companies Act 2015, Land
 * Registration Act 2012, Data Protection Act 2019, Law of Succession Act)
 * and mainstream small-firm practice.
 *
 * Seeded per-user by documentTemplates.seedBasicTemplates (upsert by name,
 * so existing accounts gain new entries without duplicates).
 */

export type { CatalogTemplate, CatalogVariable } from "./templateLibrary/types";

import { CatalogTemplate } from "./templateLibrary/types";
import { AGREEMENT_TEMPLATES_A } from "./templateLibrary/agreementsA";
import { AGREEMENT_TEMPLATES_B } from "./templateLibrary/agreementsB";
import { AGREEMENT_TEMPLATES_C } from "./templateLibrary/agreementsC";
import { AGREEMENT_TEMPLATES_D } from "./templateLibrary/agreementsD";
import { EMPLOYMENT_TEMPLATES } from "./templateLibrary/employmentA";
import { EMPLOYMENT_TEMPLATES_B } from "./templateLibrary/employmentB";
import { PROPERTY_TEMPLATES } from "./templateLibrary/propertyA";
import { PROPERTY_TEMPLATES_B } from "./templateLibrary/propertyB";
import { PROPERTY_TEMPLATES_C } from "./templateLibrary/propertyC";
import { NOTICE_TEMPLATES } from "./templateLibrary/notices";
import { CORPORATE_TEMPLATES } from "./templateLibrary/corporate";
import { LETTER_TEMPLATES } from "./templateLibrary/letters";
import { COURT_TEMPLATES } from "./templateLibrary/court";
import { ESTATE_TEMPLATES } from "./templateLibrary/estate";
import { COMPLIANCE_TEMPLATES } from "./templateLibrary/compliance";

export const TEMPLATE_CATALOG: CatalogTemplate[] = [
  ...AGREEMENT_TEMPLATES_A,
  ...AGREEMENT_TEMPLATES_B,
  ...AGREEMENT_TEMPLATES_C,
  ...AGREEMENT_TEMPLATES_D,
  ...EMPLOYMENT_TEMPLATES,
  ...EMPLOYMENT_TEMPLATES_B,
  ...PROPERTY_TEMPLATES,
  ...PROPERTY_TEMPLATES_B,
  ...PROPERTY_TEMPLATES_C,
  ...NOTICE_TEMPLATES,
  ...CORPORATE_TEMPLATES,
  ...LETTER_TEMPLATES,
  ...COURT_TEMPLATES,
  ...ESTATE_TEMPLATES,
  ...COMPLIANCE_TEMPLATES,
];
