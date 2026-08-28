// Kenyan Court Rules Database
// Based on Civil Procedure Act (Cap. 21), Limitation of Actions Act (Cap. 22), 
// Court of Appeal Rules, and Supreme Court Rules

export interface CourtRule {
  jurisdiction: string;
  ruleName: string;
  ruleCode: string;
  description: string;
  calculationMethod: string;
  daysCount: number;
  businessDaysOnly: boolean;
  sourceAct: string;
  category: string;
}

export const KENYAN_COURT_RULES: CourtRule[] = [
  // Civil Procedure Rules
  {
    jurisdiction: 'Kenya High Court',
    ruleName: 'Service of Defense',
    ruleCode: 'Order 6 Rule 1',
    description: 'Defendant must file and serve statement of defense within 14 days after entering appearance',
    calculationMethod: 'days_from_trigger',
    daysCount: 14,
    businessDaysOnly: true,
    sourceAct: 'Civil Procedure Act (Cap. 21)',
    category: 'response',
  },
  {
    jurisdiction: 'Kenya High Court',
    ruleName: 'Reply to Defense',
    ruleCode: 'Order 6 Rule 7',
    description: 'Plaintiff may file reply to defense within 14 days',
    calculationMethod: 'days_from_trigger',
    daysCount: 14,
    businessDaysOnly: true,
    sourceAct: 'Civil Procedure Act (Cap. 21)',
    category: 'response',
  },
  {
    jurisdiction: 'Kenya High Court',
    ruleName: 'Trial Conference Questionnaire',
    ruleCode: 'Order 11 Rule 6',
    description: 'File and exchange trial conference questionnaire at least 10 days before trial conference',
    calculationMethod: 'days_before_hearing',
    daysCount: 10,
    businessDaysOnly: true,
    sourceAct: 'Civil Procedure Rules 2010',
    category: 'filing',
  },
  {
    jurisdiction: 'Kenya High Court',
    ruleName: 'Trial Conference Notice',
    ruleCode: 'Order 11 Rule 6',
    description: 'Trial conference must be convened at least 30 days prior to hearing date',
    calculationMethod: 'days_before_hearing',
    daysCount: 30,
    businessDaysOnly: true,
    sourceAct: 'Civil Procedure Rules 2010',
    category: 'trial',
  },
  
  // Court of Appeal Rules
  {
    jurisdiction: 'Kenya Court of Appeal',
    ruleName: 'Notice of Appeal',
    ruleCode: 'Order 42 Rule 1',
    description: 'Notice of Appeal must be filed within 30 days from judgment date',
    calculationMethod: 'days_from_trigger',
    daysCount: 30,
    businessDaysOnly: true,
    sourceAct: 'Court of Appeal Rules 2022',
    category: 'appeal',
  },
  {
    jurisdiction: 'Kenya Court of Appeal',
    ruleName: 'Filing of Appeal Record',
    ruleCode: 'Order 42 Rule 5',
    description: 'Appeal record must be filed within 60 days of notice of appeal',
    calculationMethod: 'days_from_trigger',
    daysCount: 60,
    businessDaysOnly: true,
    sourceAct: 'Court of Appeal Rules 2022',
    category: 'appeal',
  },
  {
    jurisdiction: 'Kenya Court of Appeal',
    ruleName: 'Respondents Notice',
    ruleCode: 'Order 42 Rule 8',
    description: 'Respondent must file notice within 14 days of being served',
    calculationMethod: 'days_from_trigger',
    daysCount: 14,
    businessDaysOnly: true,
    sourceAct: 'Court of Appeal Rules 2022',
    category: 'response',
  },
  
  // Supreme Court Rules
  {
    jurisdiction: 'Kenya Supreme Court',
    ruleName: 'Notice of Appeal to Supreme Court',
    ruleCode: 'Rule 31',
    description: 'Notice of Appeal must be filed within 14 days from judgment date',
    calculationMethod: 'days_from_trigger',
    daysCount: 14,
    businessDaysOnly: true,
    sourceAct: 'Supreme Court Rules',
    category: 'appeal',
  },
  {
    jurisdiction: 'Kenya Supreme Court',
    ruleName: 'Filing of Appeal',
    ruleCode: 'Rule 32',
    description: 'Actual appeal must be filed within 30 days of notice or certification',
    calculationMethod: 'days_from_trigger',
    daysCount: 30,
    businessDaysOnly: true,
    sourceAct: 'Supreme Court Rules',
    category: 'appeal',
  },
  {
    jurisdiction: 'Kenya Supreme Court',
    ruleName: 'Respondent Objections',
    ruleCode: 'Rule 35',
    description: 'Respondent must file objections within 14 days of being served',
    calculationMethod: 'days_from_trigger',
    daysCount: 14,
    businessDaysOnly: true,
    sourceAct: 'Supreme Court Rules',
    category: 'response',
  },
  {
    jurisdiction: 'Kenya Supreme Court',
    ruleName: 'Rejoinder Filing',
    ruleCode: 'Rule 36',
    description: 'Rejoinder due within 7 days after objection deadline',
    calculationMethod: 'days_from_trigger',
    daysCount: 7,
    businessDaysOnly: true,
    sourceAct: 'Supreme Court Rules',
    category: 'response',
  },
  
  // Limitation of Actions Act (Cap. 22) - Statute of Limitations
  {
    jurisdiction: 'Kenya General',
    ruleName: 'Tort Claims Limitation',
    ruleCode: 'Section 3',
    description: 'Actions founded on tort must be brought within 3 years',
    calculationMethod: 'years_from_cause',
    daysCount: 1095, // 3 years
    businessDaysOnly: false,
    sourceAct: 'Limitation of Actions Act (Cap. 22)',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya General',
    ruleName: 'Contract Claims Limitation',
    ruleCode: 'Section 4',
    description: 'Actions founded on contract must be brought within 6 years',
    calculationMethod: 'years_from_breach',
    daysCount: 2190, // 6 years
    businessDaysOnly: false,
    sourceAct: 'Limitation of Actions Act (Cap. 22)',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya General',
    ruleName: 'Libel and Slander Limitation',
    ruleCode: 'Section 6',
    description: 'Actions for libel or slander must be brought within 12 months',
    calculationMethod: 'months_from_publication',
    daysCount: 365, // 1 year
    businessDaysOnly: false,
    sourceAct: 'Limitation of Actions Act (Cap. 22)',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya General',
    ruleName: 'Land Recovery Limitation',
    ruleCode: 'Section 7',
    description: 'Actions for recovery of land must be brought within 12 years',
    calculationMethod: 'years_from_accrual',
    daysCount: 4380, // 12 years
    businessDaysOnly: false,
    sourceAct: 'Limitation of Actions Act (Cap. 22)',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya General',
    ruleName: 'Government Tort Claims',
    ruleCode: 'Section 3(3)',
    description: 'Claims against government for tort must be brought within 12 months',
    calculationMethod: 'months_from_cause',
    daysCount: 365, // 1 year
    businessDaysOnly: false,
    sourceAct: 'Limitation of Actions Act (Cap. 22)',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya General',
    ruleName: 'Government Contract Claims',
    ruleCode: 'Section 4(3)',
    description: 'Claims against government for contract must be brought within 3 years',
    calculationMethod: 'years_from_breach',
    daysCount: 1095, // 3 years
    businessDaysOnly: false,
    sourceAct: 'Limitation of Actions Act (Cap. 22)',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya Employment',
    ruleName: 'Employment Disputes General',
    ruleCode: 'Employment Act 2007',
    description: 'Employment disputes must be filed within 3 years',
    calculationMethod: 'years_from_cause',
    daysCount: 1095, // 3 years
    businessDaysOnly: false,
    sourceAct: 'Employment Act 2007',
    category: 'limitation',
  },
  {
    jurisdiction: 'Kenya Employment',
    ruleName: 'Employment Negligence Claims',
    ruleCode: 'Employment Act 2007',
    description: 'Negligence claims in employment must be filed within 1 year',
    calculationMethod: 'year_from_incident',
    daysCount: 365, // 1 year
    businessDaysOnly: false,
    sourceAct: 'Employment Act 2007',
    category: 'limitation',
  },
];

export function calculateDeadline(
  rule: CourtRule,
  triggerDate: Date,
  excludeWeekends: boolean = true
): Date {
  const result = new Date(triggerDate);
  let daysToAdd = rule.daysCount;

  if (rule.businessDaysOnly && excludeWeekends) {
    // Add business days only
    let addedDays = 0;
    while (addedDays < daysToAdd) {
      result.setDate(result.getDate() + 1);
      const dayOfWeek = result.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        // Not Sunday (0) or Saturday (6)
        addedDays++;
      }
    }
  } else {
    // Add calendar days
    result.setDate(result.getDate() + daysToAdd);
  }

  return result;
}

// Get rules by category
export function getRulesByCategory(category: string): CourtRule[] {
  return KENYAN_COURT_RULES.filter(rule => rule.category === category);
}

// Get rules by jurisdiction
export function getRulesByJurisdiction(jurisdiction: string): CourtRule[] {
  return KENYAN_COURT_RULES.filter(rule => rule.jurisdiction === jurisdiction);
}

// Search rules by name or code
export function searchRules(query: string): CourtRule[] {
  const lowerQuery = query.toLowerCase();
  return KENYAN_COURT_RULES.filter(
    rule =>
      rule.ruleName.toLowerCase().includes(lowerQuery) ||
      rule.ruleCode.toLowerCase().includes(lowerQuery) ||
      rule.description.toLowerCase().includes(lowerQuery)
  );
}
