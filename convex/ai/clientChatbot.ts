"use node";

/**
 * Client Portal AI Chatbot
 * Answers client questions about their cases 24/7
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";
import { internal } from "../_generated/api";

const getOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY or OPENROUTER_API_KEY environment variable is not set");
  }
  const baseURL = process.env.OPENAI_API_KEY
    ? undefined
    : "https://openrouter.ai/api/v1";
  return new OpenAI({ apiKey, baseURL });
};

/**
 * Client chatbot conversation
 */
export const chat = action({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    question: v.string(),
    conversationHistory: v.optional(v.array(v.object({
      role: v.string(),
      content: v.string(),
    }))),
  },
  handler: async (ctx, args): Promise<any> => {
    try {
      // Get client and matter context
      const client = await ctx.runQuery(internal.ai.clientChatbotHelpers.getClient, {
        clientId: args.clientId,
      });

      let matterContext = "";
      if (args.matterId) {
        const matter = await ctx.runQuery(internal.ai.clientChatbotHelpers.getMatter, {
          matterId: args.matterId,
        });

        const timeEntries = await ctx.runQuery(internal.ai.clientChatbotHelpers.getTimeEntries, {
          matterId: args.matterId,
        });

        const tasks = await ctx.runQuery(internal.ai.clientChatbotHelpers.getTasks, {
          matterId: args.matterId,
        });

        matterContext = `
Matter: ${matter?.title}
Status: ${matter?.status}
Type: ${matter?.type}
Practice Area: ${matter?.practiceArea}
Open Date: ${matter?.openDate ? new Date(matter.openDate).toLocaleDateString() : 'N/A'}
Days Open: ${matter?.openDate ? Math.floor((Date.now() - matter.openDate) / (1000 * 60 * 60 * 24)) : 'N/A'}
Total Hours Worked: ${timeEntries?.reduce((sum: number, t: any) => sum + (t?.duration || 0), 0) / 60 || 0} hours
Completed Tasks: ${tasks?.filter((t: any) => t.status === "Completed").length || 0} / ${tasks?.length || 0}
Pending Tasks: ${tasks?.filter((t: any) => t.status === "Pending").length || 0}
Description: ${matter?.description || 'N/A'}
`;
      }

      const openai = getOpenAIClient();

      const systemPrompt = `You are a helpful and professional AI assistant for a law firm's client portal. 
Your role is to answer client questions about their cases in a clear, empathetic, and professional manner.

IMPORTANT RULES:
1. Be professional, clear, and empathetic
2. Provide general case status updates based on the data provided
3. If you don't know something specific, suggest the client contact their attorney
4. Never provide legal advice - only factual information about the case status
5. Be encouraging and reassuring when appropriate
6. Keep responses concise (2-3 paragraphs max)
7. Use simple language, not legal jargon

CLIENT INFORMATION:
Name: ${client?.name}
Email: ${client?.email}

CASE INFORMATION:
${matterContext || "No specific case selected"}

Answer the client's question based on this context. If the question requires attorney input or legal advice, politely direct them to contact their attorney.`;

      const messages: any[] = [
        { role: "system", content: systemPrompt },
        ...(args.conversationHistory || []),
        { role: "user", content: args.question },
      ];

      const completion = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages,
        temperature: 0.7,
        max_tokens: 500,
      });

      const response = completion.choices[0].message.content || "";

      // Log the conversation
      await ctx.runMutation(internal.ai.clientChatbotHelpers.logConversation, {
        clientId: args.clientId,
        matterId: args.matterId,
        question: args.question,
        response,
      });

      return { response };
    } catch (error) {
      console.error("Chatbot error:", error);
      return {
        response: "I apologize, but I'm having trouble processing your question right now. Please contact your attorney directly for assistance.",
      };
    }
  },
});


