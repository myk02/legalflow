"use node";

/**
 * Connect Gmail using the Google account linked to the user's Clerk sign-in.
 */

import { v } from "convex/values";
import { action } from "../_generated/server";
import { api } from "../_generated/api";
import {
  fetchClerkGoogleOAuthToken,
  fetchClerkUserPrimaryEmail,
  fetchGoogleEmailFromToken,
  tokenHasGmailSendScope,
  GMAIL_SEND_SCOPE,
} from "../lib/clerkServer";

export const connectGmailViaClerk = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("You must be signed in to connect Gmail.");
    }

    const clerkUserId =
      identity.subject || identity.tokenIdentifier?.split("|")[1] || identity.tokenIdentifier;
    if (!clerkUserId) {
      throw new Error("Could not determine your account id.");
    }

    const oauth = await fetchClerkGoogleOAuthToken(clerkUserId);
    if (!oauth) {
      return {
        success: false as const,
        needsGoogleAccount: true,
        needsReauth: false,
        message:
          "No Google account is linked to your profile. Sign in with Google or add Google in your account settings.",
      };
    }

    if (!tokenHasGmailSendScope(oauth.scopes)) {
      return {
        success: false as const,
        needsGoogleAccount: false,
        needsReauth: true,
        message:
          "Your Google account needs permission to send email. Grant access and try again.",
        requiredScope: GMAIL_SEND_SCOPE,
      };
    }

    const gmailUser =
      (await fetchGoogleEmailFromToken(oauth.token)) ||
      (await fetchClerkUserPrimaryEmail(clerkUserId));

    if (!gmailUser) {
      throw new Error("Could not determine your Gmail address.");
    }

    await ctx.runMutation(api.settings.connectGmailViaClerk, {
      gmailUser,
      clerkUserId,
    });

    return {
      success: true as const,
      email: gmailUser,
      message: `Gmail connected as ${gmailUser}`,
    };
  },
});
