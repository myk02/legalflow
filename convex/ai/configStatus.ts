"use node";

import { action } from "../_generated/server";

/** Check whether AI providers are configured on the Convex deployment. */
export const getStatus = action({
  args: {},
  handler: async () => {
    const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);
    const hasOpenAi = Boolean(process.env.OPENAI_API_KEY);

    return {
      isConfigured: hasOpenRouter || hasOpenAi,
      providers: {
        openRouter: hasOpenRouter,
        openAi: hasOpenAi,
      },
    };
  },
});
