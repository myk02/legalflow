"use node";

import { action } from "../_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";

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

export const generateTemplate = action({
  args: {
    prompt: v.string(),
  },
  handler: async (ctx, args): Promise<{
    name: string;
    description: string;
    category: string;
    practiceArea: string;
    templateContent: string;
    variables: {
      name: string;
      label: string;
      type: string;
      required: boolean;
      placeholder?: string;
      helpText?: string;
      defaultValue?: string;
      options?: string[];
    }[];
  }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const systemPrompt = `You are a legal document template generator for Kenyan law firms. 
Generate a complete legal document template based on the user's description.

Your response must be valid JSON with this exact structure:
{
  "name": "Template name (e.g. 'Retainer Agreement')",
  "description": "Brief description of what this template is for",
  "category": "One of: contract, motion, pleading, letter, agreement, compliance",
  "practiceArea": "Practice area (e.g. 'General Practice', 'Business Law', 'Litigation', 'Estate Planning', 'Employment Law', 'Family Law')",
  "templateContent": "The full template with {{variable}} placeholders and {{#if variable}}...{{/if}} conditional sections. Use proper legal formatting with numbered sections.",
  "variables": [
    {
      "name": "variable_name_lowercase_with_underscores",
      "label": "Human readable label",
      "type": "One of: text, textarea, date, number, select",
      "required": true,
      "placeholder": "Optional placeholder text",
      "helpText": "Optional help text explaining what this field is for",
      "defaultValue": "Optional default value",
      "options": ["Only for select type - list of options"]
    }
  ]
}

RULES:
1. Use {{variable_name}} syntax for variable placeholders in the template content
2. Use {{#if variable_name}}...{{/if}} and {{#if variable_name}}...{{else}}...{{/if}} for conditional sections
3. Make the template professional and legally formatted with section headers, numbering, and proper legal language
4. Variables should have snake_case names (e.g. client_name)
5. Infer variable types intelligently: dates → "date", amounts/numbers → "number", long text → "textarea"
6. Return ONLY valid JSON — no markdown, no explanation, no code fences
7. Generate at least 3 and at most 12 variables
8. Include proper signature blocks, date lines, and witness sections where appropriate
9. Use jurisdiction-appropriate language for Kenyan law`;

    try {
      const openai = getOpenAIClient();
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Create a legal document template for: ${args.prompt}` },
        ],
        temperature: 0.4,
        max_tokens: 4096,
        response_format: { type: "json_object" },
      });

      const content = completion.choices[0]?.message?.content || "{}";
      const result = JSON.parse(content);

      return {
        name: result.name || "Untitled Template",
        description: result.description || "",
        category: result.category || "contract",
        practiceArea: result.practiceArea || "General Practice",
        templateContent: result.templateContent || "",
        variables: Array.isArray(result.variables) ? result.variables : [],
      };
    } catch (error) {
      console.error("AI template generation error:", error);
      throw new Error("Failed to generate template with AI");
    }
  },
});
