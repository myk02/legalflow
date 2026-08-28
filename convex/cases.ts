import { action } from "./_generated/server";

type CaseBrief = {
  id: string;
  caseName: string;
  citation: string;
  subject: string;
  facts: string;
  issues: string;
  holding: string;
  aiFeedback: {
    completeness: number;
    strengths: string[];
    improvements: string[];
  };
};

const curatedCases: CaseBrief[] = [
  {
    id: "2010-housing-rights-mitu-bell",
    caseName: "Mitu-Bell Welfare Society v Kenya Airports Authority",
    citation: "Petition No. 164 of 2013 [2021] eKLR",
    subject: "Constitutional Law",
    facts:
      "Eviction of informal settlers near JKIA without resettlement plans prompted a challenge alleging violation of socio-economic rights under Articles 43 and 47 of the Constitution.",
    issues:
      "Whether the eviction breached the right to housing and if courts could grant structural interdicts directing resettlement mechanisms.",
    holding:
      "Supreme Court affirmed that evictions must respect dignity, ordered frameworks for relocation and endorsed structural remedies enforcing socio-economic rights.",
    aiFeedback: {
      completeness: 94,
      strengths: [
        "Clearly links facts to constitutional provisions on socio-economic rights.",
        "Highlights precedent-setting use of structural interdicts in Kenya.",
      ],
      improvements: [
        "Add reference to UN Guidelines on Evictions discussed by the Court.",
        "Note subsequent compliance reports filed by state agencies.",
      ],
    },
  },
  {
    id: "1973-contract-injunction-giella",
    caseName: "Giella v Cassman Brown & Company Limited",
    citation: "[1973] EA 358",
    subject: "Commercial Law",
    facts:
      "Applicant sought interlocutory injunction to restrain termination of a commercial distribution contract involving agricultural chemicals.",
    issues:
      "What principles govern the grant of interim injunctions in Kenyan courts?",
    holding:
      "Court of Appeal set the three-part test: prima facie case, irreparable harm and balance of convenience governing interlocutory injunctions.",
    aiFeedback: {
      completeness: 88,
      strengths: [
        "Captures the enduring three-limb injunction test applied across Kenyan jurisprudence.",
        "Provides commercial context anchoring the equitable relief.",
      ],
      improvements: [
        "Reference later refinement in Nguruman Limited v Jan Bonde Nielsen.",
        "Clarify that damages were inadequate due to market disruption evidence.",
      ],
    },
  },
  {
    id: "2017-legislative-participation-creaw",
    caseName: "Centre for Rights Education & Awareness (CREAW) v Speaker of the National Assembly",
    citation: "Petition No. 371 of 2016 [2017] eKLR",
    subject: "Legislative Process",
    facts:
      "Civil society petitioned the enactment of the Election Laws (Amendment) Act alleging minimal public participation contrary to constitutional dictates.",
    issues:
      "Whether public participation standards under Articles 10 and 118 were satisfied before passing amendments regulating elections.",
    holding:
      "High Court held that truncated consultation invalidated the amendments, reinforcing participatory democracy requirements for legislation.",
    aiFeedback: {
      completeness: 86,
      strengths: [
        "Connects facts to Articles 10 and 118 values of public participation.",
        "Summarises the remedy of declaring impugned provisions unconstitutional.",
      ],
      improvements: [
        "Mention evidentiary gaps Parliament relied upon during defence.",
        "Add note on suspension timelines granted for legislative compliance.",
      ],
    },
  },
  {
    id: "2012-jurisdiction-macharia",
    caseName: "Samuel Kamau Macharia v Kenya Commercial Bank & 2 Others",
    citation: "Supreme Court Application No. 2 of 2011 [2012] eKLR",
    subject: "Constitutional Interpretation",
    facts:
      "Applicant sought to invoke the Supreme Court’s appellate jurisdiction over a pre-2010 dispute, arguing retroactive reach of the new Constitution.",
    issues:
      "Does the Supreme Court possess inherent or retrospective jurisdiction beyond what is expressly provided in Article 163?",
    holding:
      "Supreme Court ruled its jurisdiction is purely constitutional and statutory; it cannot be expanded through judicial craft or party consent.",
    aiFeedback: {
      completeness: 92,
      strengths: [
        "Distils the principle that jurisdiction flows from the Constitution.",
        "Useful for teaching appellate pathways post-2010 reforms.",
      ],
      improvements: [
        "Insert reference to Section 14 of the Supreme Court Act considered in the decision.",
        "Add commentary on implications for legacy disputes post promulgation.",
      ],
    },
  },
  {
    id: "2019-dataprotection-okiya",
    caseName: "Okiya Omtatah Okoiti v Communication Authority of Kenya",
    citation: "Petition No. 59 of 2017 [2019] eKLR",
    subject: "Technology & Privacy",
    facts:
      "Petitioner challenged deployment of the Device Management System claiming intrusion into personal communication data without legal safeguards.",
    issues:
      "Whether mass data collection infringed privacy rights absent clear statutory authorisation and oversight.",
    holding:
      "High Court halted deployment until data protection legislation and oversight mechanisms were enacted, reinforcing proportional privacy safeguards.",
    aiFeedback: {
      completeness: 90,
      strengths: [
        "Demonstrates interplay between telecom regulation and constitutional privacy rights.",
        "Highlights court’s reliance on proportionality and legality standards.",
      ],
      improvements: [
        "Mention the interim guidelines the Authority proposed but court rejected.",
        "Link outcome to subsequent Data Protection Act, 2019 implementation.",
      ],
    },
  },
];

export const list = action({
  args: {},
  handler: async () => {
    "use node";
    return curatedCases;
  },
});
