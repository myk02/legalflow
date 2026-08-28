import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table - tracks Clerk users with trial/subscription info
  users: defineTable({
    clerkId: v.optional(v.string()),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    trialStartDate: v.number(),
    trialEndDate: v.number(),
    trialStatus: v.optional(v.string()),
    subscriptionStatus: v.optional(v.string()),
    subscriptionStartDate: v.optional(v.number()),
    subscriptionEndDate: v.optional(v.number()),
    subscriptionPlan: v.optional(v.string()),
    paystackCustomerCode: v.optional(v.string()),
    lastPaymentReference: v.optional(v.string()),
    gracePeriodDays: v.number(),
    // Set when the Clerk account is deleted; blocks further staff access.
    deactivatedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  // Paystack payments (idempotency + billing audit trail)
  paystackPayments: defineTable({
    reference: v.string(),
    userId: v.optional(v.id("users")),
    clerkId: v.optional(v.string()),
    email: v.optional(v.string()),
    plan: v.optional(v.string()), // "monthly" | "yearly"
    amount: v.number(), // subunits
    currency: v.string(),
    status: v.string(),
    channel: v.optional(v.string()),
    customerCode: v.optional(v.string()),
    source: v.optional(v.string()), // "verify" | "webhook"
    paidAt: v.number(),
  })
    .index("by_reference", ["reference"])
    .index("by_clerk_id", ["clerkId"]),

  // Subscription events
  subscriptionEvents: defineTable({
    userId: v.optional(v.string()),
    eventType: v.optional(v.string()),
    // Arbitrary event payload (was v.object({}), which rejected every
    // non-empty payload writers were already attempting to store).
    eventData: v.any(),
    timestamp: v.number(),
  }).index("by_user", ["userId"]),

  // Clients
  clients: defineTable({
    userId: v.optional(v.string()),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    company: v.optional(v.string()),
    intakeDate: v.number(),
    billingPreferences: v.optional(v.object({
      rate: v.number(),
      currency: v.string(),
      paymentTerms: v.string(),
    })),
    portalAccess: v.boolean(),
    conflictCheckStatus: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    secondaryPhone: v.optional(v.string()),
    idNumber: v.optional(v.string()),
    dateOfBirth: v.optional(v.number()),
    preferredContactMethod: v.optional(v.string()),
    emergencyContact: v.optional(v.object({
      name: v.string(),
      relationship: v.string(),
      phone: v.string(),
    })),
    tags: v.optional(v.array(v.string())),
    notes: v.optional(v.string()),
    inviteToken: v.optional(v.string()),
    inviteTokenExpiry: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"]),

  // Matters
  matters: defineTable({
    userId: v.optional(v.string()),
    clientId: v.id("clients"),
    caseNumber: v.optional(v.string()),
    title: v.string(),
    type: v.string(),
    status: v.string(),
    openDate: v.number(),
    closeDate: v.optional(v.number()),
    assignedAttorneyId: v.optional(v.string()),
    practiceArea: v.string(),
    customFields: v.object({}),
    billingRate: v.optional(v.number()),
    description: v.optional(v.string()),
    priority: v.optional(v.string()),
    nextDeadline: v.optional(v.number()),
    lastActivityDate: v.optional(v.number()),
    opposingParty: v.optional(v.string()),
    court: v.optional(v.string()),
    judge: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_clientId", ["clientId"])
    .index("by_status", ["status"])
    .index("by_assignedAttorneyId", ["assignedAttorneyId"]),

  // Time entries
  timeEntries: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    attorneyId: v.optional(v.string()),
    date: v.number(),
    duration: v.number(),
    description: v.optional(v.string()),
    billableRate: v.number(),
    billed: v.boolean(),
    invoiceId: v.optional(v.id("invoices")),
  })
    .index("by_user", ["userId"])
    .index("by_matterId", ["matterId"])
    .index("by_attorneyId", ["attorneyId"])
    .index("by_date", ["date"]),

  // AI Activity Log
  aiActivityLog: defineTable({
    userId: v.optional(v.string()),
    activityType: v.optional(v.string()),
    rawData: v.optional(v.string()),
    suggestedTimeEntry: v.optional(v.object({
      duration: v.number(),
      matterId: v.optional(v.id("matters")),
      clientName: v.optional(v.string()),
      description: v.optional(v.string()),
      confidence: v.number(),
      billable: v.boolean(),
      estimatedValue: v.optional(v.number()),
    })),
    status: v.optional(v.string()),
    acceptedTimeEntryId: v.optional(v.id("timeEntries")),
    createdAt: v.number(),
    processedAt: v.optional(v.number()),
  })
    .index("by_user_status", ["userId", "status"])
    .index("by_user_created", ["userId", "createdAt"]),

  // AI Insights
  aiInsights: defineTable({
    userId: v.optional(v.string()),
    type: v.optional(v.string()),
    priority: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    actionable: v.boolean(),
    actionUrl: v.optional(v.string()),
    actionLabel: v.optional(v.string()),
    metadata: v.any(),
    dismissed: v.boolean(),
    dismissedAt: v.optional(v.number()),
    createdAt: v.number(),
    expiresAt: v.optional(v.number()),
  })
    .index("by_user_priority", ["userId", "priority", "dismissed"])
    .index("by_user_created", ["userId", "createdAt"]),

  // Invoices
  invoices: defineTable({
    userId: v.optional(v.string()),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    invoiceNumber: v.optional(v.string()),
    issueDate: v.number(),
    date: v.number(),
    dueDate: v.number(),
    lineItems: v.array(v.object({
      description: v.optional(v.string()),
      quantity: v.number(),
      rate: v.number(),
      amount: v.number(),
    })),
    subtotal: v.number(),
    tax: v.optional(v.number()),
    total: v.number(),
    status: v.optional(v.string()),
    paymentMethod: v.optional(v.string()),
    paymentMethodIds: v.optional(v.array(v.id("paymentMethods"))),
    paidDate: v.optional(v.number()),
    notes: v.optional(v.string()),
    reminderSent: v.optional(v.boolean()),
    reminderSentAt: v.optional(v.number()),
    amount: v.optional(v.float64()),
    // Random capability token for the client-facing payment page. Shared
    // instead of the raw document id so invoice ids alone grant nothing.
    publicToken: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_clientId", ["clientId"])
    .index("by_matterId", ["matterId"])
    .index("by_status", ["status"])
    .index("by_public_token", ["publicToken"]),

  // Billing summary - user-defined manual input values for stat cards
  billingSummary: defineTable({
    userId: v.string(),
    unbilledTime: v.number(),
    sent: v.number(),
    paid: v.number(),
    overdue: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Document templates
  documentTemplates: defineTable({
    userId: v.optional(v.string()),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    subcategory: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    jurisdiction: v.optional(v.array(v.string())),
    parties: v.optional(v.array(v.string())),
    templateContent: v.optional(v.string()),
    bodyTemplate: v.optional(v.string()),
    variables: v.array(v.object({
      name: v.string(),
      label: v.string(),
      type: v.string(),
      required: v.boolean(),
      placeholder: v.optional(v.string()),
      helpText: v.optional(v.string()),
      defaultValue: v.optional(v.string()),
      options: v.optional(v.array(v.string())),
    })),
    conditionalLogic: v.optional(v.array(v.object({
      condition: v.optional(v.string()),
      action: v.optional(v.string()),
      target: v.optional(v.string()),
    }))),
    createdBy: v.optional(v.string()),
    createdDate: v.number(),
    currentVersion: v.optional(v.number()),
    isActive: v.boolean(),
    usageCount: v.number(),
    previewImage: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    thumbnailDescription: v.optional(v.string()),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    difficulty: v.optional(v.string()),
    estimatedTime: v.optional(v.number()),
    estimatedMinutes: v.optional(v.number()),
    popularity: v.optional(v.number()),
    fieldCount: v.optional(v.number()),
    sourceUrl: v.optional(v.string()),
    license: v.optional(v.string()),
    attorneyReviewed: v.optional(v.boolean()),
    reviewStatus: v.optional(v.string()),
    reviewNotes: v.optional(v.string()),
    reviewedBy: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
    previewText: v.optional(v.string()),
    useCase: v.optional(v.string()),
    keyProvisions: v.optional(v.array(v.string())),
    slug: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_category", ["category"])
    .index("by_practice_area", ["practiceArea"])
    .index("by_slug", ["slug"])
    .index("by_subcategory", ["subcategory"]),

  // Clause library
  clauseLibrary: defineTable({
    userId: v.optional(v.string()),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    category: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    tags: v.array(v.string()),
    jurisdiction: v.optional(v.string()),
    createdBy: v.optional(v.string()),
    createdDate: v.number(),
    usageCount: v.number(),
  }).index("by_user", ["userId"]),

  // Generated documents
  generatedDocuments: defineTable({
    userId: v.optional(v.string()),
    templateId: v.id("documentTemplates"),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    documentName: v.optional(v.string()),
    generatedContent: v.optional(v.string()),
    variables: v.object({}),
    generatedBy: v.optional(v.string()),
    generatedDate: v.number(),
    status: v.optional(v.string()),
    storageUrl: v.optional(v.string()),
  }).index("by_user", ["userId"]),

  // Template versions
  templateVersions: defineTable({
    templateId: v.id("documentTemplates"),
    versionNumber: v.number(),
    templateContent: v.optional(v.string()),
    variables: v.array(v.object({
      name: v.string(),
      label: v.string(),
      type: v.string(),
      required: v.boolean(),
      placeholder: v.optional(v.string()),
      helpText: v.optional(v.string()),
      defaultValue: v.optional(v.string()),
      options: v.optional(v.array(v.string())),
    })),
    conditionalLogic: v.optional(v.array(v.object({
      condition: v.optional(v.string()),
      action: v.optional(v.string()),
      target: v.optional(v.string()),
    }))),
    changeDescription: v.optional(v.string()),
    createdBy: v.string(),
    createdAt: v.number(),
  }).index("by_template", ["templateId"]),

  // Email templates
  emailTemplates: defineTable({
    userId: v.optional(v.string()),
    name: v.optional(v.string()),
    subject: v.optional(v.string()),
    body: v.optional(v.string()),
    category: v.optional(v.string()),
    variables: v.array(v.object({
      name: v.optional(v.string()),
      label: v.optional(v.string()),
      defaultValue: v.optional(v.string()),
    })),
    createdBy: v.optional(v.string()),
    createdDate: v.number(),
    isActive: v.boolean(),
    usageCount: v.number(),
  }).index("by_user", ["userId"]),

  // Documents
  documents: defineTable({
    userId: v.optional(v.string()),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    fileName: v.optional(v.string()),
    fileType: v.optional(v.string()),
    uploadDate: v.number(),
    uploadedBy: v.optional(v.string()),
    tags: v.array(v.string()),
    version: v.number(),
    storageId: v.optional(v.string()),
    storageUrl: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    documentType: v.optional(v.string()),
    isFavorite: v.optional(v.boolean()),
    parentFolderId: v.optional(v.id("documents")),
    isFolder: v.optional(v.boolean()),
    folderPath: v.optional(v.string()),
    // Inline content for AI/template-generated documents (no stored blob).
    generatedContent: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_matterId", ["matterId"])
    .index("by_clientId", ["clientId"])
    .index("by_parentFolderId", ["parentFolderId"]),

  // Tasks
  tasks: defineTable({
    userId: v.optional(v.string()),
    matterId: v.optional(v.id("matters")),
    assignedTo: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    dueDate: v.number(),
    priority: v.optional(v.string()),
    status: v.optional(v.string()),
    createdBy: v.optional(v.string()),
    createdDate: v.number(),
    completedDate: v.optional(v.number()),
    isRecurring: v.optional(v.boolean()),
    recurringPattern: v.optional(v.object({
      frequency: v.optional(v.string()),
      interval: v.number(),
      endDate: v.optional(v.number()),
    })),
    dependsOn: v.optional(v.array(v.id("tasks"))),
    templateId: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_matterId", ["matterId"])
    .index("by_assignedTo", ["assignedTo"])
    .index("by_status", ["status"]),

  // Appointments
  appointments: defineTable({
    userId: v.optional(v.string()),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    start: v.number(),
    end: v.number(),
    title: v.optional(v.string()),
    type: v.optional(v.string()),
    location: v.optional(v.string()),
    attendees: v.array(v.string()),
    notes: v.optional(v.string()),
    reminderSent: v.boolean(),
    createdDate: v.number(),
    // First-class hearing marker so court dates can be counted/reported
    // without string matching. Derived from type/title when not provided.
    isHearing: v.optional(v.boolean()),
    eventType: v.optional(v.string()),
    videoConferenceLink: v.optional(v.string()),
    color: v.optional(v.string()),
    externalCalendarId: v.optional(v.string()),
    externalCalendarSource: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_start", ["start"])
    .index("by_matterId", ["matterId"]),

  // Settings - firm-wide settings (single record)
  settings: defineTable({
    userId: v.optional(v.string()),
    firmName: v.optional(v.string()),
    firmAddress: v.optional(v.string()),
    firmPhone: v.optional(v.string()),
    firmEmail: v.optional(v.string()),
    firmWebsite: v.optional(v.string()),
    practiceAreas: v.optional(v.array(v.string())),
    defaultHourlyRate: v.optional(v.number()),
    taxRate: v.optional(v.number()),
    currency: v.optional(v.string()),
    invoicePrefix: v.optional(v.string()),
    paymentTerms: v.optional(v.number()),
    bankName: v.optional(v.string()),
    bankAccountNumber: v.optional(v.string()),
    bankRoutingNumber: v.optional(v.string()),
    bankAccountName: v.optional(v.string()),
    gmailUser: v.optional(v.string()),
    gmailAppPassword: v.optional(v.string()),
    gmailConnected: v.optional(v.boolean()),
    gmailConnectedAt: v.optional(v.number()),
    gmailClerkUserId: v.optional(v.string()),
    gmailConnectionMethod: v.optional(v.string()),
    gmailAccessToken: v.optional(v.string()),
    gmailRefreshToken: v.optional(v.string()),
    gmailTokenExpiresAt: v.optional(v.number()),
    emailNotifications: v.optional(v.boolean()),
    taskReminders: v.optional(v.boolean()),
    appointmentReminders: v.optional(v.boolean()),
    invoiceReminders: v.optional(v.boolean()),
    weeklyReports: v.optional(v.boolean()),
    updatedAt: v.optional(v.number()),
  }).index("by_user", ["userId"]),

  // Court rules
  courtRules: defineTable({
    jurisdiction: v.optional(v.string()),
    ruleName: v.optional(v.string()),
    ruleCode: v.optional(v.string()),
    description: v.optional(v.string()),
    calculationMethod: v.optional(v.string()),
    daysCount: v.number(),
    businessDaysOnly: v.boolean(),
    sourceAct: v.optional(v.string()),
    category: v.optional(v.string()),
  }),

  // Deadline rules
  deadlineRules: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    ruleName: v.optional(v.string()),
    triggerEvent: v.optional(v.string()),
    triggerDate: v.number(),
    deadlineDate: v.number(),
    courtRuleId: v.optional(v.id("courtRules")),
    description: v.optional(v.string()),
    priority: v.optional(v.string()),
    status: v.optional(v.string()),
    reminders: v.array(v.object({
      daysBefore: v.number(),
      sent: v.boolean(),
      sentDate: v.optional(v.number()),
    })),
    createdBy: v.optional(v.string()),
    createdDate: v.number(),
  }).index("by_user", ["userId"]),

  // Leads
  leads: defineTable({
    userId: v.optional(v.string()),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    details: v.optional(v.string()),
    preferredStart: v.optional(v.number()),
    preferredEnd: v.optional(v.number()),
    lastEmailSent: v.optional(v.number()),
    status: v.optional(v.string()),
    source: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    conflictCheckId: v.optional(v.id("conflictChecks")),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
  }).index("by_user", ["userId"]),

  // Analytics
  analytics: defineTable({
    userId: v.optional(v.string()),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    metricType: v.optional(v.string()),
    period: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.number(),
    value: v.number(),
    metadata: v.object({}),
    calculatedDate: v.number(),
  }).index("by_user", ["userId"]),

  // Conflict checks
  conflictChecks: defineTable({
    userId: v.optional(v.string()),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    checkType: v.optional(v.string()),
    status: v.optional(v.string()),
    conflictsFound: v.array(v.object({
      type: v.optional(v.string()),
      description: v.optional(v.string()),
      relatedClientId: v.optional(v.id("clients")),
      relatedMatterId: v.optional(v.id("matters")),
      severity: v.optional(v.string()),
    })),
    performedBy: v.optional(v.string()),
    performedDate: v.number(),
    resolution: v.optional(v.string()),
    waiverDocumentUrl: v.optional(v.string()),
  }).index("by_user", ["userId"]),

  // Related parties
  relatedParties: defineTable({
    clientId: v.id("clients"),
    partyName: v.optional(v.string()),
    partyType: v.optional(v.string()),
    relationship: v.optional(v.string()),
    contactInfo: v.optional(v.string()),
    addedDate: v.number(),
  }),

  // Compliance alerts
  complianceAlerts: defineTable({
    userId: v.optional(v.string()),
    type: v.optional(v.string()),
    severity: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    status: v.optional(v.string()),
    assignedTo: v.optional(v.string()),
    createdDate: v.number(),
    resolvedDate: v.optional(v.number()),
    notes: v.optional(v.string()),
  }).index("by_user", ["userId"]),

  // Document versions
  documentVersions: defineTable({
    userId: v.optional(v.string()),
    documentId: v.id("documents"),
    version: v.number(),
    content: v.optional(v.string()),
    changes: v.optional(v.string()),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_document", ["documentId"]),

  // Matter status history
  matterStatusHistory: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    previousStatus: v.optional(v.string()),
    newStatus: v.optional(v.string()),
    changedBy: v.optional(v.string()),
    changedAt: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_matter", ["matterId"]),

  // Recurring invoices
  recurringInvoices: defineTable({
    userId: v.optional(v.string()),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    description: v.optional(v.string()),
    amount: v.number(),
    frequency: v.optional(v.string()),
    dayOfMonth: v.number(),
    nextGeneration: v.number(),
    lastGenerated: v.optional(v.number()),
    endDate: v.optional(v.number()),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"]),

  // Predictions
  predictions: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    predictionType: v.optional(v.string()),
    prediction: v.optional(v.string()),
    confidence: v.number(),
    factors: v.array(v.object({
      factor: v.optional(v.string()),
      weight: v.number(),
      impact: v.optional(v.string()),
    })),
    modelVersion: v.optional(v.string()),
    generatedDate: v.number(),
    actualOutcome: v.optional(v.string()),
    accuracy: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_matter", ["matterId"]),

  // Benchmarks
  benchmarks: defineTable({
    practiceArea: v.optional(v.string()),
    metricType: v.optional(v.string()),
    value: v.number(),
    percentile50: v.number(),
    percentile75: v.number(),
    percentile90: v.number(),
    sampleSize: v.number(),
    lastUpdated: v.number(),
    jurisdiction: v.optional(v.string()),
  }),

  // Communication log
  communicationLog: defineTable({
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    type: v.optional(v.string()),
    subject: v.optional(v.string()),
    content: v.optional(v.string()),
    sentBy: v.optional(v.string()),
    sentTo: v.optional(v.string()),
    sentDate: v.number(),
    status: v.optional(v.string()),
    automationRuleId: v.optional(v.id("automationRules")),
  })
    .index("by_matterId", ["matterId"])
    .index("by_clientId", ["clientId"]),

  // Document metadata
  documentMetadata: defineTable({
    documentId: v.id("documents"),
    documentType: v.optional(v.string()),
    parties: v.array(v.object({
      name: v.optional(v.string()),
      role: v.optional(v.string()),
      contact: v.optional(v.string()),
      confidence: v.number(),
    })),
    dates: v.object({
      execution: v.optional(v.number()),
      deadlines: v.array(v.object({
        date: v.number(),
        description: v.optional(v.string()),
        type: v.optional(v.string()),
        confidence: v.number(),
      })),
      expiration: v.optional(v.number()),
    }),
    jurisdiction: v.optional(v.string()),
    financialTerms: v.optional(v.object({
      totalValue: v.optional(v.number()),
      currency: v.optional(v.string()),
      paymentSchedule: v.optional(v.string()),
      confidence: v.number(),
    })),
    keyClauses: v.array(v.object({
      clauseType: v.optional(v.string()),
      content: v.optional(v.string()),
      present: v.boolean(),
      location: v.optional(v.string()),
    })),
    riskFlags: v.array(v.object({
      severity: v.optional(v.string()),
      category: v.optional(v.string()),
      description: v.optional(v.string()),
      recommendation: v.optional(v.string()),
      confidence: v.number(),
    })),
    overallRiskScore: v.number(),
    complianceChecks: v.array(v.object({
      regulation: v.optional(v.string()),
      status: v.optional(v.string()),
      details: v.optional(v.string()),
    })),
    extractedText: v.optional(v.string()),
    confidence: v.number(),
    extractedAt: v.number(),
    extractedBy: v.optional(v.string()),
    reviewedBy: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
  }).index("by_document", ["documentId"]),

  // Document comments
  documentComments: defineTable({
    documentId: v.id("documents"),
    parentCommentId: v.optional(v.id("documentComments")),
    content: v.optional(v.string()),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
    resolved: v.boolean(),
    resolvedBy: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
    mentions: v.array(v.string()),
    textSelection: v.optional(v.object({
      start: v.number(),
      end: v.number(),
      text: v.optional(v.string()),
    })),
  }).index("by_document", ["documentId"]),

  // Case updates
  caseUpdates: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    clientId: v.id("clients"),
    status: v.optional(v.string()),
    description: v.optional(v.string()),
    updatedBy: v.optional(v.string()),
    updatedAt: v.number(),
    emailSent: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_matter", ["matterId"])
    .index("by_client", ["clientId"]),

  // Payments
  payments: defineTable({
    userId: v.optional(v.string()),
    invoiceId: v.optional(v.id("invoices")),
    clientId: v.id("clients"),
    amount: v.number(),
    paymentDate: v.number(),
    method: v.optional(v.string()),
    reference: v.optional(v.string()),
    receiptSent: v.boolean(),
    receiptSentAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"])
    .index("by_invoice", ["invoiceId"]),

  // Case status
  caseStatus: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    status: v.optional(v.string()),
    statusDate: v.number(),
    notes: v.optional(v.string()),
    updatedBy: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_matter", ["matterId"]),

  // Compliance items
  complianceItems: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    dueDate: v.number(),
    status: v.optional(v.string()),
    priority: v.optional(v.string()),
    assignedTo: v.optional(v.string()),
    completedDate: v.optional(v.number()),
    completedBy: v.optional(v.string()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Court dates
  courtDates: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    title: v.optional(v.string()),
    courtName: v.optional(v.string()),
    judge: v.optional(v.string()),
    dateTime: v.number(),
    duration: v.number(),
    location: v.optional(v.string()),
    type: v.optional(v.string()),
    status: v.optional(v.string()),
    notes: v.optional(v.string()),
    reminderSent: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Case milestones
  caseMilestones: defineTable({
    userId: v.optional(v.string()),
    matterId: v.id("matters"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    targetDate: v.number(),
    completedDate: v.optional(v.number()),
    status: v.optional(v.string()),
    category: v.optional(v.string()),
    isAutoGenerated: v.boolean(),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Retainers
  retainers: defineTable({
    userId: v.optional(v.string()),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    amount: v.number(),
    balance: v.number(),
    status: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.optional(v.number()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Payment plans
  paymentPlans: defineTable({
    userId: v.optional(v.string()),
    clientId: v.id("clients"),
    invoiceId: v.optional(v.id("invoices")),
    totalAmount: v.number(),
    paidAmount: v.number(),
    installmentAmount: v.number(),
    frequency: v.optional(v.string()),
    nextPaymentDate: v.number(),
    status: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Activity logs
  activityLogs: defineTable({
    userId: v.optional(v.string()),
    sessionId: v.optional(v.string()),
    activityType: v.union(
      v.literal("page_view"),
      v.literal("data_create"),
      v.literal("data_update"),
      v.literal("data_delete"),
      v.literal("action"),
      v.literal("search"),
      v.literal("filter")
    ),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    entityName: v.optional(v.string()),
    page: v.optional(v.string()),
    action: v.optional(v.string()),
    metadata: v.optional(v.any()),
    timestamp: v.number(),
    duration: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_session", ["sessionId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_user_and_timestamp", ["userId", "timestamp"]),

  // Automation rules
  automationRules: defineTable({
    userId: v.optional(v.string()),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    enabled: v.boolean(),
    trigger: v.union(
      v.string(),
      v.object({
        type: v.optional(v.string()),
        conditions: v.any(),
      })
    ),
    triggerConditions: v.optional(v.object({})),
    actions: v.array(v.any()),
    emailTemplateId: v.optional(v.id("emailTemplates")),
    isActive: v.optional(v.boolean()),
    createdBy: v.optional(v.string()),
    createdDate: v.optional(v.number()),
    executionCount: v.optional(v.number()),
    lastRun: v.optional(v.number()),
    runCount: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_enabled", ["enabled"]),

  // Automation logs
  automationLogs: defineTable({
    ruleId: v.id("automationRules"),
    ruleName: v.optional(v.string()),
    executedAt: v.number(),
    result: v.optional(v.string()),
    context: v.optional(v.any()),
    error: v.optional(v.string()),
  })
    .index("by_rule", ["ruleId"])
    .index("by_timestamp", ["executedAt"]),

  // User preferences
  userPreferences: defineTable({
    userId: v.optional(v.string()),
    favorites: v.array(v.object({
      itemType: v.optional(v.string()),
      itemId: v.optional(v.string()),
      itemTitle: v.optional(v.string()),
      addedAt: v.number(),
    })),
    recentItems: v.array(v.object({
      itemType: v.optional(v.string()),
      itemId: v.optional(v.string()),
      itemTitle: v.optional(v.string()),
      accessedAt: v.number(),
    })),
    pinnedItems: v.array(v.object({
      itemType: v.optional(v.string()),
      itemId: v.optional(v.string()),
      itemTitle: v.optional(v.string()),
      pinnedAt: v.number(),
    })),
    sidebarCollapsed: v.boolean(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Team members
  teamMembers: defineTable({
    userId: v.optional(v.string()),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    status: v.optional(v.string()),
    permissions: v.optional(v.array(v.string())),
    joinedAt: v.number(),
    invitedBy: v.optional(v.string()),
    lastActiveAt: v.optional(v.number()),
    // Firm scoping: subject of the firm owner. Rows without a firmId are
    // legacy and only manageable by whoever invited them.
    firmId: v.optional(v.string()),
  })
    .index("by_user_id", ["userId"])
    .index("by_email", ["email"])
    .index("by_status", ["status"])
    .index("by_firm_id", ["firmId"]),

  // Team invitations
  teamInvitations: defineTable({
    email: v.optional(v.string()),
    role: v.optional(v.string()),
    message: v.optional(v.string()),
    token: v.optional(v.string()),
    invitedBy: v.optional(v.string()),
    invitedAt: v.number(),
    expiresAt: v.number(),
    status: v.optional(v.string()),
    acceptedAt: v.optional(v.number()),
    firmId: v.optional(v.string()),
    lastEmailDelivered: v.optional(v.boolean()),
    lastEmailAttemptAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"])
    .index("by_status", ["status"])
    .index("by_firm_id", ["firmId"]),

  // User sessions
  userSessions: defineTable({
    userId: v.optional(v.string()),
    sessionToken: v.optional(v.string()),
    device: v.optional(v.string()),
    browser: v.optional(v.string()),
    os: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    location: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    createdAt: v.number(),
    lastActiveAt: v.number(),
    expiresAt: v.number(),
    isActive: v.boolean(),
  })
    .index("by_user_id", ["userId"])
    .index("by_session_token", ["sessionToken"])
    .index("by_is_active", ["isActive"]),

  // Security settings
  securitySettings: defineTable({
    userId: v.optional(v.string()),
    twoFactorEnabled: v.boolean(),
    twoFactorMethod: v.optional(v.string()),
    twoFactorSecret: v.optional(v.string()),
    twoFactorPhone: v.optional(v.string()),
    backupCodes: v.optional(v.array(v.string())),
    lastPasswordChange: v.optional(v.number()),
    securityQuestions: v.optional(v.array(v.object({
      question: v.optional(v.string()),
      answerHash: v.optional(v.string()),
    }))),
    trustedDevices: v.optional(v.array(v.object({
      deviceId: v.optional(v.string()),
      deviceName: v.optional(v.string()),
      addedAt: v.number(),
    }))),
  }).index("by_user_id", ["userId"]),

  // Security audit log
  securityAuditLog: defineTable({
    userId: v.optional(v.string()),
    eventType: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    location: v.optional(v.string()),
    success: v.boolean(),
    metadata: v.optional(v.any()),
    timestamp: v.number(),
  })
    .index("by_user_id", ["userId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_event_type", ["eventType"]),

  // Data exports
  dataExports: defineTable({
    userId: v.optional(v.string()),
    exportType: v.optional(v.string()),
    format: v.optional(v.string()),
    status: v.optional(v.string()),
    fileUrl: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    recordCount: v.optional(v.number()),
    requestedAt: v.number(),
    completedAt: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  })
    .index("by_user_id", ["userId"])
    .index("by_status", ["status"])
    .index("by_requested_at", ["requestedAt"]),

  // Payment methods
  paymentMethods: defineTable({
    userId: v.optional(v.string()),
    type: v.optional(v.string()),
    isDefault: v.boolean(),
    displayName: v.optional(v.string()),
    details: v.array(v.object({
      label: v.string(),
      value: v.string(),
    })),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_id", ["userId"])
    .index("by_is_default", ["isDefault"]),

  // Favorites
  favorites: defineTable({
    userId: v.optional(v.string()),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    addedAt: v.number(),
  })
    .index("by_user", ["userId", "addedAt"])
    .index("by_user_entity", ["userId", "entityType", "entityId"]),

  // Recent items
  recentItems: defineTable({
    userId: v.optional(v.string()),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    entityTitle: v.optional(v.string()),
    viewedAt: v.number(),
  })
    .index("by_user_viewed", ["userId", "viewedAt"])
    .index("by_user_entity", ["userId", "entityType", "entityId"]),

  // Matter templates
  matterTemplates: defineTable({
    name: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    taskTemplates: v.array(v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      priority: v.optional(v.string()),
      daysFromStart: v.number(),
      assignedToRole: v.optional(v.string()),
    })),
    folderStructure: v.array(v.string()),
    milestones: v.array(v.object({
      title: v.optional(v.string()),
      daysFromStart: v.number(),
    })),
    customFields: v.array(v.object({
      name: v.optional(v.string()),
      type: v.optional(v.string()),
      required: v.boolean(),
      options: v.optional(v.array(v.string())),
    })),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
    isPublic: v.boolean(),
    usageCount: v.number(),
  }).index("by_practice_area", ["practiceArea"]),

  // Calendar integrations
  calendarIntegrations: defineTable({
    userId: v.optional(v.string()),
    provider: v.optional(v.string()),
    accessToken: v.optional(v.string()),
    refreshToken: v.optional(v.string()),
    tokenExpiry: v.number(),
    calendarId: v.optional(v.string()),
    syncEnabled: v.boolean(),
    lastSyncedAt: v.optional(v.number()),
    syncDirection: v.optional(v.string()),
    settings: v.optional(v.object({
      syncFrequency: v.optional(v.string()),
      calendarsToSync: v.optional(v.array(v.string())),
      colorMapping: v.optional(v.any()),
      conflictResolution: v.optional(v.string()),
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Calendar sync log
  calendarSyncLog: defineTable({
    integrationId: v.id("calendarIntegrations"),
    syncedAt: v.number(),
    direction: v.optional(v.string()),
    eventsCount: v.number(),
    errors: v.optional(v.array(v.string())),
    status: v.optional(v.string()),
  }).index("by_integration", ["integrationId", "syncedAt"]),

  // Task templates
  taskTemplates: defineTable({
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    tasks: v.array(v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      priority: v.optional(v.string()),
      daysFromTrigger: v.number(),
      duration: v.optional(v.number()),
      assignToRole: v.optional(v.string()),
      dependencies: v.optional(v.array(v.number())),
      checklist: v.optional(v.array(v.string())),
    })),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
    isPublic: v.boolean(),
    usageCount: v.number(),
  }).index("by_practice_area", ["practiceArea"]),

  // Integrations
  integrations: defineTable({
    name: v.optional(v.string()),
    type: v.optional(v.string()),
    provider: v.optional(v.string()),
    userId: v.optional(v.string()),
    accessToken: v.optional(v.string()),
    refreshToken: v.optional(v.string()),
    tokenExpiry: v.optional(v.number()),
    apiKey: v.optional(v.string()),
    config: v.any(),
    isActive: v.boolean(),
    lastUsed: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_user_provider", ["userId", "provider"]),

  // Webhooks
  webhooks: defineTable({
    name: v.optional(v.string()),
    url: v.optional(v.string()),
    secret: v.optional(v.string()),
    events: v.array(v.string()),
    isActive: v.boolean(),
    lastTriggered: v.optional(v.number()),
    failureCount: v.number(),
    userId: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Custom reports
  customReports: defineTable({
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    createdBy: v.optional(v.string()),
    dataSource: v.optional(v.string()),
    fields: v.array(v.string()),
    filters: v.array(v.object({
      field: v.optional(v.string()),
      operator: v.optional(v.string()),
      value: v.any(),
    })),
    groupBy: v.optional(v.string()),
    sortBy: v.object({
      field: v.optional(v.string()),
      direction: v.optional(v.string()),
    }),
    visualization: v.optional(v.object({
      type: v.optional(v.string()),
      xAxis: v.optional(v.string()),
      yAxis: v.optional(v.string()),
    })),
    isPublic: v.boolean(),
    category: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_creator", ["createdBy"]),

  // Scheduled reports
  scheduledReports: defineTable({
    reportId: v.id("customReports"),
    schedule: v.optional(v.string()),
    recipients: v.array(v.string()),
    format: v.optional(v.string()),
    isActive: v.boolean(),
    lastRun: v.optional(v.number()),
    nextRun: v.number(),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_next_run", ["nextRun"]),

  // Saved searches
  savedSearches: defineTable({
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    userId: v.optional(v.string()),
    searchQuery: v.optional(v.string()),
    filters: v.any(),
    entityTypes: v.array(v.string()),
    isPublic: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Messages
  messages: defineTable({
    threadId: v.id("messageThreads"),
    senderId: v.optional(v.string()),
    senderType: v.optional(v.string()),
    senderName: v.optional(v.string()),
    content: v.optional(v.string()),
    attachments: v.optional(v.array(v.object({
      name: v.optional(v.string()),
      url: v.optional(v.string()),
      size: v.number(),
      type: v.optional(v.string()),
    }))),
    sentAt: v.number(),
    readAt: v.optional(v.number()),
    readBy: v.optional(v.array(v.string())),
    editedAt: v.optional(v.number()),
    isDeleted: v.optional(v.boolean()),
  }).index("by_thread", ["threadId", "sentAt"]),

  // Message threads
  messageThreads: defineTable({
    matterId: v.optional(v.id("matters")),
    clientId: v.id("clients"),
    subject: v.optional(v.string()),
    participants: v.array(v.string()),
    lastMessageAt: v.number(),
    lastMessagePreview: v.optional(v.string()),
    lastMessageSender: v.optional(v.string()),
    unreadCount: v.optional(v.object({})),
    isArchived: v.boolean(),
    priority: v.optional(v.string()),
    status: v.optional(v.string()),
    assignedTo: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    createdAt: v.number(),
  })
    .index("by_client", ["clientId", "lastMessageAt"])
    .index("by_matter", ["matterId"])
    .index("by_assigned", ["assignedTo"]),

  // Client portal access
  clientPortalAccess: defineTable({
    clientId: v.id("clients"),
    email: v.optional(v.string()),
    passwordHash: v.optional(v.string()),
    lastLogin: v.optional(v.number()),
    loginCount: v.number(),
    isActive: v.boolean(),
    twoFactorEnabled: v.boolean(),
    twoFactorSecret: v.optional(v.string()),
    resetToken: v.optional(v.string()),
    resetTokenExpiry: v.optional(v.number()),
    preferences: v.optional(v.object({
      emailNotifications: v.boolean(),
      smsNotifications: v.boolean(),
      language: v.optional(v.string()),
      timezone: v.optional(v.string()),
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_client", ["clientId"])
    .index("by_email", ["email"]),

  // Shared documents
  sharedDocuments: defineTable({
    documentId: v.id("documents"),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    sharedBy: v.optional(v.string()),
    sharedAt: v.number(),
    expiresAt: v.optional(v.number()),
    canDownload: v.boolean(),
    requiresSignature: v.boolean(),
    signedAt: v.optional(v.number()),
    viewedAt: v.optional(v.number()),
    viewCount: v.number(),
    accessLog: v.optional(v.array(v.object({
      action: v.optional(v.string()),
      timestamp: v.number(),
      ipAddress: v.optional(v.string()),
    }))),
  })
    .index("by_client", ["clientId", "sharedAt"])
    .index("by_document", ["documentId"]),

  // Attorney availability
  attorneyAvailability: defineTable({
    userId: v.optional(v.string()),
    dayOfWeek: v.number(),
    startTime: v.optional(v.string()),
    endTime: v.optional(v.string()),
    isAvailable: v.boolean(),
    timezone: v.optional(v.string()),
    bufferBefore: v.number(),
    bufferAfter: v.number(),
    appointmentTypes: v.array(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_day", ["dayOfWeek"]),

  // Appointment types
  appointmentTypes: defineTable({
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    duration: v.number(),
    color: v.optional(v.string()),
    isActive: v.boolean(),
    requiresApproval: v.boolean(),
    allowSelfScheduling: v.boolean(),
    minNotice: v.number(),
    maxAdvance: v.number(),
    price: v.optional(v.number()),
    createdAt: v.number(),
  }),

  // Communication events
  communicationEvents: defineTable({
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    eventType: v.optional(v.string()),
    eventId: v.optional(v.string()),
    title: v.optional(v.string()),
    preview: v.optional(v.string()),
    priority: v.optional(v.string()),
    status: v.optional(v.string()),
    requiresResponse: v.boolean(),
    respondedAt: v.optional(v.number()),
    respondedBy: v.optional(v.string()),
    assignedTo: v.optional(v.string()),
    timestamp: v.number(),
  })
    .index("by_client", ["clientId", "timestamp"])
    .index("by_matter", ["matterId"])
    .index("by_status", ["status", "timestamp"])
    .index("by_assigned", ["assignedTo"]),

  // Portal notifications
  portalNotifications: defineTable({
    clientId: v.id("clients"),
    type: v.optional(v.string()),
    title: v.optional(v.string()),
    message: v.optional(v.string()),
    link: v.optional(v.string()),
    isRead: v.boolean(),
    sentAt: v.number(),
    readAt: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
  })
    .index("by_client", ["clientId", "sentAt"])
    .index("by_read", ["clientId", "isRead"]),

  // Email campaigns (Mailjet)
  campaigns: defineTable({
    name: v.string(),
    subject: v.optional(v.string()),
    htmlContent: v.optional(v.string()),
    textContent: v.optional(v.string()),
    templateId: v.optional(v.number()),
    templateVariables: v.optional(v.any()),
    scheduledAt: v.optional(v.number()),
    status: v.string(), // draft, scheduled, sending, sent, failed
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
    sentAt: v.optional(v.number()),
    totalRecipients: v.number(),
    successfulSends: v.number(),
    failedSends: v.number(),
    openCount: v.number(),
    clickCount: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_creator", ["createdBy"])
    .index("by_created", ["createdAt"]),

  // Campaign recipients list
  campaignRecipients: defineTable({
    email: v.string(),
    name: v.optional(v.string()),
    variables: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_email", ["email"]),

  // Campaign-recipient link (tracks which recipients are in which campaign)
  campaignRecipientLinks: defineTable({
    campaignId: v.id("campaigns"),
    recipientId: v.id("campaignRecipients"),
    status: v.string(), // pending, sent, failed, opened, clicked
    sentAt: v.optional(v.number()),
    openedAt: v.optional(v.number()),
    clickedAt: v.optional(v.number()),
  })
    .index("by_campaign", ["campaignId"])
    .index("by_recipient", ["recipientId"])
    .index("by_status", ["status"]),

  // Notification preferences — per-user granular control over email notifications
  notificationPreferences: defineTable({
    userId: v.optional(v.string()),
    // Appointment notifications
    appointmentConfirmation: v.boolean(),
    appointmentReminder: v.boolean(),
    appointmentCancellation: v.boolean(),
    // Invoice notifications
    invoiceCreated: v.boolean(),
    invoiceOverdue: v.boolean(),
    // Payment notifications
    paymentReceipt: v.boolean(),
    // Task notifications
    taskUpcoming: v.boolean(),
    taskOverdue: v.boolean(),
    // Case notifications
    caseUpdate: v.boolean(),
    // Client notifications
    clientWelcome: v.boolean(),
    // Digest notifications
    weeklyDigest: v.boolean(),
    // Use AI-generated templates (true) or static templates (false)
    useAiTemplates: v.boolean(),
    // Mailjet template sync
    mailjetTemplateId: v.optional(v.object({
      appointmentConfirmation: v.optional(v.number()),
      appointmentReminder: v.optional(v.number()),
      appointmentCancellation: v.optional(v.number()),
      invoiceCreated: v.optional(v.number()),
      invoiceOverdue: v.optional(v.number()),
      paymentReceipt: v.optional(v.number()),
      taskUpcoming: v.optional(v.number()),
      taskOverdue: v.optional(v.number()),
      caseUpdate: v.optional(v.number()),
      clientWelcome: v.optional(v.number()),
      weeklyDigest: v.optional(v.number()),
    })),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"]),

  // Interview sessions - Mode 2: AI Interview Agent
  interviewSessions: defineTable({
    userId: v.string(),
    templateId: v.id("documentTemplates"),
    sessionId: v.string(),
    baseQuestions: v.string(), // JSON string of InterviewQuestionDefinition[]
    allQuestions: v.string(), // JSON string of InterviewQuestionDefinition[]
    questionGroups: v.string(), // JSON string of QuestionGroup[]
    answers: v.any(),
    currentGroupIndex: v.number(),
    currentQuestionIndexInGroup: v.number(),
    status: v.union(v.literal("active"), v.literal("completed"), v.literal("abandoned"), v.literal("cancelled")),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    generatedDocumentId: v.optional(v.id("generatedDocuments")),
  })
    .index("by_user", ["userId"])
    .index("by_session", ["sessionId"])
    .index("by_user_status", ["userId", "status"]),

  // Refinement sessions - Mode 4: Document Refinement Agent
  refinementSessions: defineTable({
    userId: v.string(),
    documentId: v.id("generatedDocuments"),
    sessionId: v.string(),
    suggestions: v.optional(v.array(v.any())),
    appliedChanges: v.optional(v.array(v.any())),
    rejectedChanges: v.optional(v.array(v.any())),
    qualityScore: v.optional(v.number()),
    riskFlags: v.optional(v.array(v.string())),
    complianceStatus: v.optional(v.string()),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_document", ["documentId"])
    .index("by_session", ["sessionId"]),

  // Delivery sessions - Mode 5: Delivery Agent
  deliverySessions: defineTable({
    userId: v.string(),
    documentId: v.id("generatedDocuments"),
    sessionId: v.string(),
    method: v.union(v.literal("email"), v.literal("download"), v.literal("share-link"), v.literal("signature")),
    recipientEmail: v.optional(v.string()),
    recipientName: v.optional(v.string()),
    emailSubject: v.optional(v.string()),
    emailBody: v.optional(v.string()),
    sentAt: v.optional(v.number()),
    viewedAt: v.optional(v.number()),
    signedAt: v.optional(v.number()),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("viewed"), v.literal("signed"), v.literal("expired")),
    trackingEvents: v.optional(v.array(v.object({
      event: v.string(),
      timestamp: v.number(),
      ipAddress: v.optional(v.string()),
    }))),
    requiresSignature: v.optional(v.boolean()),
    signatureMethod: v.optional(v.string()),
    expiryDate: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_document", ["documentId"])
    .index("by_session", ["sessionId"])
    .index("by_status", ["status"]),

  // ============================================================
  // PHASE 1: E-SIGNATURE
  // ============================================================
  signatureRequests: defineTable({
    userId: v.string(),
    documentId: v.id("documents"),
    documentName: v.string(),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    recipientName: v.string(),
    recipientEmail: v.string(),
    message: v.optional(v.string()),
    signingOrder: v.optional(v.number()),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("viewed"), v.literal("signed"), v.literal("declined"), v.literal("expired")),
    signatureData: v.optional(v.string()),
    signedAt: v.optional(v.number()),
    signedIp: v.optional(v.string()),
    signedUserAgent: v.optional(v.string()),
    viewedAt: v.optional(v.number()),
    viewedIp: v.optional(v.string()),
    viewedUserAgent: v.optional(v.string()),
    sentAt: v.number(),
    expiresAt: v.optional(v.number()),
    declineReason: v.optional(v.string()),
    reminderSentAt: v.optional(v.number()),
    accessToken: v.optional(v.string()),
    documentHash: v.optional(v.string()),
    signedDocumentHash: v.optional(v.string()),
    consentCapturedAt: v.optional(v.number()),
    lastVerifiedAt: v.optional(v.number()),
    lastIntegrityResult: v.optional(v.union(v.literal("match"), v.literal("mismatch"))),
    auditTrail: v.optional(v.array(v.object({
      event: v.string(),
      timestamp: v.number(),
      ipAddress: v.optional(v.string()),
      userAgent: v.optional(v.string()),
      details: v.optional(v.string()),
    }))),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_document", ["documentId"])
    .index("by_client", ["clientId"])
    .index("by_status", ["status"])
    .index("by_recipient_email", ["recipientEmail"])
    .index("by_token", ["accessToken"]),

  // ============================================================
  // PHASE 1: TRUST ACCOUNTING
  // ============================================================
  trustAccounts: defineTable({
    userId: v.string(),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    accountName: v.string(),
    accountNumber: v.optional(v.string()),
    bankName: v.optional(v.string()),
    openingBalance: v.number(),
    currentBalance: v.number(),
    status: v.union(v.literal("active"), v.literal("closed")),
    lastTransactionDate: v.optional(v.number()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"])
    .index("by_matter", ["matterId"]),

  trustTransactions: defineTable({
    trustAccountId: v.id("trustAccounts"),
    userId: v.string(),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    invoiceId: v.optional(v.id("invoices")),
    type: v.union(v.literal("deposit"), v.literal("withdrawal"), v.literal("transfer"), v.literal("fee"), v.literal("refund"), v.literal("adjustment")),
    amount: v.number(),
    balanceBefore: v.number(),
    balanceAfter: v.number(),
    description: v.string(),
    reference: v.optional(v.string()),
    transactionDate: v.number(),
    reconciled: v.boolean(),
    reconciledDate: v.optional(v.number()),
    reconciledBy: v.optional(v.string()),
    createdBy: v.string(),
    createdAt: v.number(),
    notes: v.optional(v.string()),
    category: v.optional(v.string()),
  })
    .index("by_account", ["trustAccountId"])
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"])
    .index("by_matter", ["matterId"])
    .index("by_reconciled", ["reconciled"]),

  trustReconciliation: defineTable({
    trustAccountId: v.id("trustAccounts"),
    userId: v.string(),
    statementBalance: v.number(),
    ledgerBalance: v.number(),
    difference: v.number(),
    reconciliationDate: v.number(),
    status: v.union(v.literal("in_progress"), v.literal("completed"), v.literal("discrepancy")),
    discrepancies: v.optional(v.array(v.object({
      type: v.string(),
      description: v.string(),
      amount: v.number(),
    }))),
    notes: v.optional(v.string()),
    completedBy: v.optional(v.string()),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_account", ["trustAccountId"])
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // ============================================================
  // PHASE 1: SMS MESSAGING
  // ============================================================
  smsConversations: defineTable({
    userId: v.string(),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    phoneNumber: v.string(),
    clientName: v.string(),
    lastMessageAt: v.number(),
    lastMessagePreview: v.optional(v.string()),
    lastMessageDirection: v.union(v.literal("sent"), v.literal("received")),
    unreadCount: v.number(),
    status: v.union(v.literal("active"), v.literal("archived")),
    isMuted: v.boolean(),
    tags: v.optional(v.array(v.string())),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"])
    .index("by_matter", ["matterId"])
    .index("by_status", ["status", "lastMessageAt"]),

  smsMessages: defineTable({
    conversationId: v.id("smsConversations"),
    userId: v.string(),
    direction: v.union(v.literal("sent"), v.literal("received")),
    content: v.string(),
    fromNumber: v.string(),
    toNumber: v.string(),
    status: v.union(v.literal("queued"), v.literal("sent"), v.literal("delivered"), v.literal("failed"), v.literal("read")),
    twilioSid: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
    sentAt: v.number(),
    deliveredAt: v.optional(v.number()),
    readAt: v.optional(v.number()),
    segments: v.optional(v.number()),
    cost: v.optional(v.number()),
    metadata: v.optional(v.any()),
  })
    .index("by_conversation", ["conversationId", "sentAt"])
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_twilio_sid", ["twilioSid"]),

  smsTemplates: defineTable({
    userId: v.string(),
    name: v.string(),
    content: v.string(),
    category: v.optional(v.string()),
    variables: v.array(v.object({
      name: v.string(),
      label: v.string(),
      defaultValue: v.optional(v.string()),
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
    usageCount: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_category", ["category"]),
});
