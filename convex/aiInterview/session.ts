import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { defaultSequencingStrategy, templateVariablesToInterviewQuestions, processFollowUpQuestions, validateAnswer, InterviewQuestionDefinition, QuestionGroup } from "./questionEngine";

// Interview session states
export type InterviewSessionStatus = "active" | "completed" | "cancelled";

// Interview session definition stored in database
export interface InterviewSession {
  _id: string;
  userId: string;
  templateId: string;
  sessionId: string;
  baseQuestions: InterviewQuestionDefinition[]; // Original questions from template
  allQuestions: InterviewQuestionDefinition[]; // Questions including follow-ups
  questionGroups: QuestionGroup[]; // Grouped questions for presentation
  currentGroupIndex: number;
  currentQuestionIndexInGroup: number;
  answers: Record<string, any>;
  status: InterviewSessionStatus;
  startedAt: number;
  completedAt?: number;
}

// Create a new interview session
export const createSession = mutation({
  args: {
    templateSlug: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    // Look up the template by slug
    const template = await ctx.db
      .query("documentTemplates")
      .withIndex("by_slug", (q) => q.eq("slug", args.templateSlug))
      .first();

    if (!template) throw new Error(`Template with slug "${args.templateSlug}" not found`);

    // Convert template variables to interview questions
    const baseQuestions: InterviewQuestionDefinition[] = templateVariablesToInterviewQuestions(template.variables || []);

    // Process follow-up questions (initially none since we have no answers yet)
    const allQuestions: InterviewQuestionDefinition[] = processFollowUpQuestions(baseQuestions, {});

    // Group questions for presentation (2-3 at a time)
    const questionGroups: QuestionGroup[] = defaultSequencingStrategy.groupQuestions(allQuestions);

    // Generate a session ID for tracking
    const sessionId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    const sessionRecordId = await ctx.db.insert("interviewSessions", {
      userId,
      templateId: template._id,
      sessionId,
      baseQuestions: JSON.stringify(baseQuestions),
      allQuestions: JSON.stringify(allQuestions),
      questionGroups: JSON.stringify(questionGroups),
      currentGroupIndex: 0,
      currentQuestionIndexInGroup: 0,
      answers: {},
      status: "active",
      startedAt: Date.now(),
    });

    return sessionRecordId;
  },
});

// Get interview session by ID
export const getSession = query({
  args: {
    sessionId: v.id("interviewSessions"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const session = await ctx.db.get(args.sessionId);
    if (!session) throw new Error("Session not found");
    if (session.userId !== userId) throw new Error("Unauthorized");

    // Parse JSON fields back to objects
    return {
      ...session,
      baseQuestions: JSON.parse(session.baseQuestions),
      allQuestions: JSON.parse(session.allQuestions),
      questionGroups: JSON.parse(session.questionGroups),
    };
  },
});

// Update interview session answers
export const updateAnswers = mutation({
  args: {
    sessionId: v.id("interviewSessions"),
    answers: v.any(),
    currentGroupIndex: v.number(),
    currentQuestionIndexInGroup: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const session = await ctx.db.get(args.sessionId);
    if (!session) throw new Error("Session not found");
    if (session.userId !== userId) throw new Error("Unauthorized");

    // Parse stored JSON fields
    const baseQuestions: InterviewQuestionDefinition[] = JSON.parse(session.baseQuestions);
    const allQuestions: InterviewQuestionDefinition[] = JSON.parse(session.allQuestions);
    const questionGroups: QuestionGroup[] = JSON.parse(session.questionGroups);

    // Validate the answer if we're updating a specific question
    let validationError: string | null = null;
    if (args.currentGroupIndex !== undefined && args.currentQuestionIndexInGroup !== undefined) {
      const currentGroup = questionGroups[args.currentGroupIndex];
      if (currentGroup) {
        const currentQuestion = currentGroup.questions[args.currentQuestionIndexInGroup];
        if (currentQuestion) {
          const validationResult = validateAnswer(currentQuestion, args.answers[currentQuestion.key]);
          if (!validationResult.isValid) {
            validationError = validationError || "";
            validationError += validationResult.errorMessage || "";
          }
        }
      }
    }

    // If there's a validation error, throw it
    if (validationError) {
      throw new Error(validationError);
    }

    // Merge new answers with existing ones
    const mergedAnswers = { ...session.answers, ...args.answers };
    
    // Re-process follow-up questions with new answers
    const updatedAllQuestions: InterviewQuestionDefinition[] = processFollowUpQuestions(baseQuestions, mergedAnswers);
    const updatedQuestionGroups: QuestionGroup[] = defaultSequencingStrategy.groupQuestions(updatedAllQuestions);
    
    // Determine next position
    let nextGroupIndex = args.currentGroupIndex !== undefined ? args.currentGroupIndex : session.currentGroupIndex;
    let nextQuestionIndex = args.currentQuestionIndexInGroup !== undefined ? args.currentQuestionIndexInGroup : session.currentQuestionIndexInGroup;
    
    // If we've completed the current question, move to next
    const currentGroup = questionGroups[nextGroupIndex];
    if (currentGroup) {
      const currentQuestion = currentGroup.questions[nextQuestionIndex];
      if (currentQuestion && mergedAnswers[currentQuestion.key] !== undefined) {
        nextQuestionIndex++;
        
        // If we've finished the current group, move to next group
        if (nextQuestionIndex >= currentGroup.questions.length) {
          nextQuestionIndex = 0;
          nextGroupIndex++;
        }
      }
    }

    // Update the session
    await ctx.db.patch(args.sessionId, {
      answers: mergedAnswers,
      allQuestions: JSON.stringify(updatedAllQuestions),
      questionGroups: JSON.stringify(updatedQuestionGroups),
      currentGroupIndex: nextGroupIndex,
      currentQuestionIndexInGroup: nextQuestionIndex,
      status: 
        nextGroupIndex >= updatedQuestionGroups.length 
          ? "completed" 
          : "active",
      completedAt: 
        nextGroupIndex >= updatedQuestionGroups.length 
          ? Date.now() 
          : undefined,
    });

    return { success: true };
  },
});

// Get next question for interview session
export const getNextQuestion = query({
  args: {
    sessionId: v.id("interviewSessions"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const session = await ctx.db.get(args.sessionId);
    if (!session) throw new Error("Session not found");
    if (session.userId !== userId) throw new Error("Unauthorized");

    // Parse stored JSON fields
    const questionGroups: QuestionGroup[] = JSON.parse(session.questionGroups);

    if (session.status !== "active") {
      return { 
        question: null, 
        isComplete: true,
        progress: {
          current: session.currentGroupIndex * 3 + session.currentQuestionIndexInGroup, // Approximate
          total: questionGroups.reduce((sum, group) => sum + group.questions.length, 0),
          percentage: 100
        }
      };
    }

    // Use the sequencing strategy to get the next question
    const result = defaultSequencingStrategy.getNextQuestion(
      questionGroups,
      session.currentGroupIndex,
      session.currentQuestionIndexInGroup,
      session.answers
    );

    let question: InterviewQuestionDefinition | null = null;
    if (!result.isAllComplete && result.questionIndex !== undefined && result.questionIndex !== null) {
      const group = questionGroups[result.groupIndex];
      if (group) {
        question = group.questions[result.questionIndex];
      }
    }

    return { 
      question,
      isComplete: result.isAllComplete,
      progress: {
        current: result.isAllComplete ? 
          questionGroups.reduce((sum, group) => sum + group.questions.length, 0) :
          (result.groupIndex * 3 + result.questionIndex), // Approximate
        total: questionGroups.reduce((sum, group) => sum + group.questions.length, 0),
        percentage: result.isAllComplete ? 100 : 
          Math.round(((result.groupIndex * 3 + result.questionIndex) / 
          questionGroups.reduce((sum, group) => sum + group.questions.length, 0)) * 100)
      }
    };
  },
});

// Complete interview session and return collected data
export const completeSession = mutation({
  args: {
    sessionId: v.id("interviewSessions"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const session = await ctx.db.get(args.sessionId);
    if (!session) throw new Error("Session not found");
    if (session.userId !== userId) throw new Error("Unauthorized");

    if (session.status !== "completed" && session.status !== "active") {
      throw new Error("Session is not ready for completion");
    }

    // Mark as completed
    await ctx.db.patch(args.sessionId, {
      status: "completed",
      completedAt: Date.now(),
    });

    // Return the collected data in the format expected by the drafting agent
    // In a real implementation, we would get the template slug from the template
    const template = await ctx.db.get(session.templateId);
    const templateSlug = template?.slug || "";

    return {
      template_slug: templateSlug,
      collected_fields: session.answers,
    };
  },
});

// Cancel interview session
export const cancelSession = mutation({
  args: {
    sessionId: v.id("interviewSessions"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const session = await ctx.db.get(args.sessionId);
    if (!session) throw new Error("Session not found");
    if (session.userId !== userId) throw new Error("Unauthorized");

    await ctx.db.patch(args.sessionId, {
      status: "cancelled",
    });

    return { success: true };
  },
});

// Get interview sessions for user
export const getUserSessions = query({
  args: {},
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const sessions = await ctx.db
      .query("interviewSessions")
      .filter((q) => q.eq(q.field("userId"), userId))
      .order("desc")
      .collect();

    // Parse JSON fields for each session
    return sessions.map(session => ({
      ...session,
      baseQuestions: JSON.parse(session.baseQuestions),
      allQuestions: JSON.parse(session.allQuestions),
      questionGroups: JSON.parse(session.questionGroups),
    }));
  },
});