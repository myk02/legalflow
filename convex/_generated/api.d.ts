/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accessPolicy from "../accessPolicy.js";
import type * as actions_clerkGmail from "../actions/clerkGmail.js";
import type * as actions_gmailConnection from "../actions/gmailConnection.js";
import type * as actions_gmailOAuth from "../actions/gmailOAuth.js";
import type * as activityLogs from "../activityLogs.js";
import type * as aiAgent_automation from "../aiAgent/automation.js";
import type * as aiAgent_comprehensiveScan from "../aiAgent/comprehensiveScan.js";
import type * as aiAgent_naturalLanguage from "../aiAgent/naturalLanguage.js";
import type * as aiAgent_predictions from "../aiAgent/predictions.js";
import type * as aiInterview_questionEngine from "../aiInterview/questionEngine.js";
import type * as aiInterview_session from "../aiInterview/session.js";
import type * as ai_activityAnalyzer from "../ai/activityAnalyzer.js";
import type * as ai_activityTracker from "../ai/activityTracker.js";
import type * as ai_aiClient from "../ai/aiClient.js";
import type * as ai_clientChatbot from "../ai/clientChatbot.js";
import type * as ai_clientChatbotHelpers from "../ai/clientChatbotHelpers.js";
import type * as ai_configStatus from "../ai/configStatus.js";
import type * as ai_deadlineCalculator from "../ai/deadlineCalculator.js";
import type * as ai_deadlineCalculatorHelpers from "../ai/deadlineCalculatorHelpers.js";
import type * as ai_documentAnalysis from "../ai/documentAnalysis.js";
import type * as ai_documentAnalysisHelpers from "../ai/documentAnalysisHelpers.js";
import type * as ai_documentGeneration from "../ai/documentGeneration.js";
import type * as ai_insights from "../ai/insights.js";
import type * as ai_matterIntelligence from "../ai/matterIntelligence.js";
import type * as ai_matterIntelligenceHelpers from "../ai/matterIntelligenceHelpers.js";
import type * as ai_templateGeneration from "../ai/templateGeneration.js";
import type * as apitemplate from "../apitemplate.js";
import type * as appointments from "../appointments.js";
import type * as auth from "../auth.js";
import type * as billingSummary from "../billingSummary.js";
import type * as caseNotes from "../caseNotes.js";
import type * as caseUpdates from "../caseUpdates.js";
import type * as cases from "../cases.js";
import type * as clauseLibrary from "../clauseLibrary.js";
import type * as clients from "../clients.js";
import type * as communicationLog from "../communicationLog.js";
import type * as communications from "../communications.js";
import type * as conflictChecks from "../conflictChecks.js";
import type * as crons from "../crons.js";
import type * as dataExport from "../dataExport.js";
import type * as documentAnalysis from "../documentAnalysis.js";
import type * as documentAnalysisHelpers from "../documentAnalysisHelpers.js";
import type * as documentGeneration from "../documentGeneration.js";
import type * as documentMetadata from "../documentMetadata.js";
import type * as documentTemplates from "../documentTemplates.js";
import type * as documentVersions from "../documentVersions.js";
import type * as documents from "../documents.js";
import type * as emailTemplates from "../emailTemplates.js";
import type * as email_actions from "../email/actions.js";
import type * as email_aiActions from "../email/aiActions.js";
import type * as email_aiNotificationTemplates from "../email/aiNotificationTemplates.js";
import type * as email_campaignAi from "../email/campaignAi.js";
import type * as email_campaigns from "../email/campaigns.js";
import type * as email_campaignsActions from "../email/campaignsActions.js";
import type * as email_clientEmailAi from "../email/clientEmailAi.js";
import type * as email_config from "../email/config.js";
import type * as email_gmailApi from "../email/gmailApi.js";
import type * as email_leadAutomation from "../email/leadAutomation.js";
import type * as email_leadTemplates from "../email/leadTemplates.js";
import type * as email_logging from "../email/logging.js";
import type * as email_mailjetConfig from "../email/mailjetConfig.js";
import type * as email_mailjetService from "../email/mailjetService.js";
import type * as email_mailjetTemplateSync from "../email/mailjetTemplateSync.js";
import type * as email_notification from "../email/notification.js";
import type * as email_sendDocument from "../email/sendDocument.js";
import type * as email_service from "../email/service.js";
import type * as email_signatureWorkflows from "../email/signatureWorkflows.js";
import type * as email_teamInvites from "../email/teamInvites.js";
import type * as email_templates_AppointmentTemplates from "../email/templates/AppointmentTemplates.js";
import type * as email_templates_BaseTemplate from "../email/templates/BaseTemplate.js";
import type * as email_templates_CaseStatusTemplates from "../email/templates/CaseStatusTemplates.js";
import type * as email_templates_CaseUpdateTemplate from "../email/templates/CaseUpdateTemplate.js";
import type * as email_templates_ClientWelcomeTemplate from "../email/templates/ClientWelcomeTemplate.js";
import type * as email_templates_InvoiceTemplates from "../email/templates/InvoiceTemplates.js";
import type * as email_templates_PaymentTemplates from "../email/templates/PaymentTemplates.js";
import type * as email_templates_SignatureTemplates from "../email/templates/SignatureTemplates.js";
import type * as email_test from "../email/test.js";
import type * as email_webhookService from "../email/webhookService.js";
import type * as esignatureIntegrity from "../esignatureIntegrity.js";
import type * as esignatureInternal from "../esignatureInternal.js";
import type * as esignatureReminders from "../esignatureReminders.js";
import type * as esignatures from "../esignatures.js";
import type * as favorites from "../favorites.js";
import type * as folders from "../folders.js";
import type * as http from "../http.js";
import type * as intake from "../intake.js";
import type * as invoicePayments from "../invoicePayments.js";
import type * as invoicePaymentsInternal from "../invoicePaymentsInternal.js";
import type * as invoiceReminders from "../invoiceReminders.js";
import type * as invoices from "../invoices.js";
import type * as lib_certificateGenerator from "../lib/certificateGenerator.js";
import type * as lib_clerkServer from "../lib/clerkServer.js";
import type * as lib_encryption from "../lib/encryption.js";
import type * as lib_firmScope from "../lib/firmScope.js";
import type * as lib_ownership from "../lib/ownership.js";
import type * as lib_paystackLogic from "../lib/paystackLogic.js";
import type * as lib_pdfGenerator from "../lib/pdfGenerator.js";
import type * as lib_sentry from "../lib/sentry.js";
import type * as lib_serverAudit from "../lib/serverAudit.js";
import type * as lib_sha256 from "../lib/sha256.js";
import type * as lib_webhookValidation from "../lib/webhookValidation.js";
import type * as matterStatusHistory from "../matterStatusHistory.js";
import type * as matterTemplates from "../matterTemplates.js";
import type * as matters from "../matters.js";
import type * as messages from "../messages.js";
import type * as migrations_forceTrialTo14Days from "../migrations/forceTrialTo14Days.js";
import type * as migrations_listClients from "../migrations/listClients.js";
import type * as migrations_migrateUserIdInternal from "../migrations/migrateUserIdInternal.js";
import type * as notificationCrons from "../notificationCrons.js";
import type * as notificationPreferences from "../notificationPreferences.js";
import type * as paymentMethods from "../paymentMethods.js";
import type * as paymentReminders from "../paymentReminders.js";
import type * as payments from "../payments.js";
import type * as paystack from "../paystack.js";
import type * as paystackInternal from "../paystackInternal.js";
import type * as portal from "../portal.js";
import type * as portalEnhanced from "../portalEnhanced.js";
import type * as recentItems from "../recentItems.js";
import type * as recurringInvoicesInternal from "../recurringInvoicesInternal.js";
import type * as reports from "../reports.js";
import type * as reports_builder from "../reports/builder.js";
import type * as reports_executor from "../reports/executor.js";
import type * as reports_reportEmailer from "../reports/reportEmailer.js";
import type * as reports_scheduler from "../reports/scheduler.js";
import type * as reports_templates from "../reports/templates.js";
import type * as search from "../search.js";
import type * as security from "../security.js";
import type * as session from "../session.js";
import type * as settings from "../settings.js";
import type * as smsMessaging from "../smsMessaging.js";
import type * as subscriptionReminders from "../subscriptionReminders.js";
import type * as taskTemplates from "../taskTemplates.js";
import type * as tasks from "../tasks.js";
import type * as team from "../team.js";
import type * as templateCatalog from "../templateCatalog.js";
import type * as templateEngine from "../templateEngine.js";
import type * as templateLibrary_agreementsA from "../templateLibrary/agreementsA.js";
import type * as templateLibrary_agreementsB from "../templateLibrary/agreementsB.js";
import type * as templateLibrary_agreementsC from "../templateLibrary/agreementsC.js";
import type * as templateLibrary_agreementsD from "../templateLibrary/agreementsD.js";
import type * as templateLibrary_compliance from "../templateLibrary/compliance.js";
import type * as templateLibrary_corporate from "../templateLibrary/corporate.js";
import type * as templateLibrary_court from "../templateLibrary/court.js";
import type * as templateLibrary_employmentA from "../templateLibrary/employmentA.js";
import type * as templateLibrary_employmentB from "../templateLibrary/employmentB.js";
import type * as templateLibrary_estate from "../templateLibrary/estate.js";
import type * as templateLibrary_letters from "../templateLibrary/letters.js";
import type * as templateLibrary_notices from "../templateLibrary/notices.js";
import type * as templateLibrary_propertyA from "../templateLibrary/propertyA.js";
import type * as templateLibrary_propertyB from "../templateLibrary/propertyB.js";
import type * as templateLibrary_propertyC from "../templateLibrary/propertyC.js";
import type * as templateLibrary_types from "../templateLibrary/types.js";
import type * as timeEntries from "../timeEntries.js";
import type * as trial from "../trial.js";
import type * as trialReminders from "../trialReminders.js";
import type * as trustAccounts from "../trustAccounts.js";
import type * as upload from "../upload.js";
import type * as userPreferences from "../userPreferences.js";
import type * as users from "../users.js";
import type * as usersSync from "../usersSync.js";
import type * as webhooks from "../webhooks.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accessPolicy: typeof accessPolicy;
  "actions/clerkGmail": typeof actions_clerkGmail;
  "actions/gmailConnection": typeof actions_gmailConnection;
  "actions/gmailOAuth": typeof actions_gmailOAuth;
  activityLogs: typeof activityLogs;
  "aiAgent/automation": typeof aiAgent_automation;
  "aiAgent/comprehensiveScan": typeof aiAgent_comprehensiveScan;
  "aiAgent/naturalLanguage": typeof aiAgent_naturalLanguage;
  "aiAgent/predictions": typeof aiAgent_predictions;
  "aiInterview/questionEngine": typeof aiInterview_questionEngine;
  "aiInterview/session": typeof aiInterview_session;
  "ai/activityAnalyzer": typeof ai_activityAnalyzer;
  "ai/activityTracker": typeof ai_activityTracker;
  "ai/aiClient": typeof ai_aiClient;
  "ai/clientChatbot": typeof ai_clientChatbot;
  "ai/clientChatbotHelpers": typeof ai_clientChatbotHelpers;
  "ai/configStatus": typeof ai_configStatus;
  "ai/deadlineCalculator": typeof ai_deadlineCalculator;
  "ai/deadlineCalculatorHelpers": typeof ai_deadlineCalculatorHelpers;
  "ai/documentAnalysis": typeof ai_documentAnalysis;
  "ai/documentAnalysisHelpers": typeof ai_documentAnalysisHelpers;
  "ai/documentGeneration": typeof ai_documentGeneration;
  "ai/insights": typeof ai_insights;
  "ai/matterIntelligence": typeof ai_matterIntelligence;
  "ai/matterIntelligenceHelpers": typeof ai_matterIntelligenceHelpers;
  "ai/templateGeneration": typeof ai_templateGeneration;
  apitemplate: typeof apitemplate;
  appointments: typeof appointments;
  auth: typeof auth;
  billingSummary: typeof billingSummary;
  caseNotes: typeof caseNotes;
  caseUpdates: typeof caseUpdates;
  cases: typeof cases;
  clauseLibrary: typeof clauseLibrary;
  clients: typeof clients;
  communicationLog: typeof communicationLog;
  communications: typeof communications;
  conflictChecks: typeof conflictChecks;
  crons: typeof crons;
  dataExport: typeof dataExport;
  documentAnalysis: typeof documentAnalysis;
  documentAnalysisHelpers: typeof documentAnalysisHelpers;
  documentGeneration: typeof documentGeneration;
  documentMetadata: typeof documentMetadata;
  documentTemplates: typeof documentTemplates;
  documentVersions: typeof documentVersions;
  documents: typeof documents;
  emailTemplates: typeof emailTemplates;
  "email/actions": typeof email_actions;
  "email/aiActions": typeof email_aiActions;
  "email/aiNotificationTemplates": typeof email_aiNotificationTemplates;
  "email/campaignAi": typeof email_campaignAi;
  "email/campaigns": typeof email_campaigns;
  "email/campaignsActions": typeof email_campaignsActions;
  "email/clientEmailAi": typeof email_clientEmailAi;
  "email/config": typeof email_config;
  "email/gmailApi": typeof email_gmailApi;
  "email/leadAutomation": typeof email_leadAutomation;
  "email/leadTemplates": typeof email_leadTemplates;
  "email/logging": typeof email_logging;
  "email/mailjetConfig": typeof email_mailjetConfig;
  "email/mailjetService": typeof email_mailjetService;
  "email/mailjetTemplateSync": typeof email_mailjetTemplateSync;
  "email/notification": typeof email_notification;
  "email/sendDocument": typeof email_sendDocument;
  "email/service": typeof email_service;
  "email/signatureWorkflows": typeof email_signatureWorkflows;
  "email/teamInvites": typeof email_teamInvites;
  "email/templates/AppointmentTemplates": typeof email_templates_AppointmentTemplates;
  "email/templates/BaseTemplate": typeof email_templates_BaseTemplate;
  "email/templates/CaseStatusTemplates": typeof email_templates_CaseStatusTemplates;
  "email/templates/CaseUpdateTemplate": typeof email_templates_CaseUpdateTemplate;
  "email/templates/ClientWelcomeTemplate": typeof email_templates_ClientWelcomeTemplate;
  "email/templates/InvoiceTemplates": typeof email_templates_InvoiceTemplates;
  "email/templates/PaymentTemplates": typeof email_templates_PaymentTemplates;
  "email/templates/SignatureTemplates": typeof email_templates_SignatureTemplates;
  "email/test": typeof email_test;
  "email/webhookService": typeof email_webhookService;
  esignatureIntegrity: typeof esignatureIntegrity;
  esignatureInternal: typeof esignatureInternal;
  esignatureReminders: typeof esignatureReminders;
  esignatures: typeof esignatures;
  favorites: typeof favorites;
  folders: typeof folders;
  http: typeof http;
  intake: typeof intake;
  invoicePayments: typeof invoicePayments;
  invoicePaymentsInternal: typeof invoicePaymentsInternal;
  invoiceReminders: typeof invoiceReminders;
  invoices: typeof invoices;
  "lib/certificateGenerator": typeof lib_certificateGenerator;
  "lib/clerkServer": typeof lib_clerkServer;
  "lib/encryption": typeof lib_encryption;
  "lib/firmScope": typeof lib_firmScope;
  "lib/ownership": typeof lib_ownership;
  "lib/paystackLogic": typeof lib_paystackLogic;
  "lib/pdfGenerator": typeof lib_pdfGenerator;
  "lib/sentry": typeof lib_sentry;
  "lib/serverAudit": typeof lib_serverAudit;
  "lib/sha256": typeof lib_sha256;
  "lib/webhookValidation": typeof lib_webhookValidation;
  matterStatusHistory: typeof matterStatusHistory;
  matterTemplates: typeof matterTemplates;
  matters: typeof matters;
  messages: typeof messages;
  "migrations/forceTrialTo14Days": typeof migrations_forceTrialTo14Days;
  "migrations/listClients": typeof migrations_listClients;
  "migrations/migrateUserIdInternal": typeof migrations_migrateUserIdInternal;
  notificationCrons: typeof notificationCrons;
  notificationPreferences: typeof notificationPreferences;
  paymentMethods: typeof paymentMethods;
  paymentReminders: typeof paymentReminders;
  payments: typeof payments;
  paystack: typeof paystack;
  paystackInternal: typeof paystackInternal;
  portal: typeof portal;
  portalEnhanced: typeof portalEnhanced;
  recentItems: typeof recentItems;
  recurringInvoicesInternal: typeof recurringInvoicesInternal;
  reports: typeof reports;
  "reports/builder": typeof reports_builder;
  "reports/executor": typeof reports_executor;
  "reports/reportEmailer": typeof reports_reportEmailer;
  "reports/scheduler": typeof reports_scheduler;
  "reports/templates": typeof reports_templates;
  search: typeof search;
  security: typeof security;
  session: typeof session;
  settings: typeof settings;
  smsMessaging: typeof smsMessaging;
  subscriptionReminders: typeof subscriptionReminders;
  taskTemplates: typeof taskTemplates;
  tasks: typeof tasks;
  team: typeof team;
  templateCatalog: typeof templateCatalog;
  templateEngine: typeof templateEngine;
  "templateLibrary/agreementsA": typeof templateLibrary_agreementsA;
  "templateLibrary/agreementsB": typeof templateLibrary_agreementsB;
  "templateLibrary/agreementsC": typeof templateLibrary_agreementsC;
  "templateLibrary/agreementsD": typeof templateLibrary_agreementsD;
  "templateLibrary/compliance": typeof templateLibrary_compliance;
  "templateLibrary/corporate": typeof templateLibrary_corporate;
  "templateLibrary/court": typeof templateLibrary_court;
  "templateLibrary/employmentA": typeof templateLibrary_employmentA;
  "templateLibrary/employmentB": typeof templateLibrary_employmentB;
  "templateLibrary/estate": typeof templateLibrary_estate;
  "templateLibrary/letters": typeof templateLibrary_letters;
  "templateLibrary/notices": typeof templateLibrary_notices;
  "templateLibrary/propertyA": typeof templateLibrary_propertyA;
  "templateLibrary/propertyB": typeof templateLibrary_propertyB;
  "templateLibrary/propertyC": typeof templateLibrary_propertyC;
  "templateLibrary/types": typeof templateLibrary_types;
  timeEntries: typeof timeEntries;
  trial: typeof trial;
  trialReminders: typeof trialReminders;
  trustAccounts: typeof trustAccounts;
  upload: typeof upload;
  userPreferences: typeof userPreferences;
  users: typeof users;
  usersSync: typeof usersSync;
  webhooks: typeof webhooks;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
