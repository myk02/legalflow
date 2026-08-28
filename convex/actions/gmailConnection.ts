"use node";

/**
 * Gmail Connection Test Action
 * Tests Gmail SMTP connection before saving credentials
 */

import { v } from "convex/values";
import { action } from "../_generated/server";
import nodemailer from "nodemailer";

export const testGmailConnection = action({
  args: {
    gmailUser: v.string(),
    gmailAppPassword: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      // Create a test transporter
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: args.gmailUser,
          pass: args.gmailAppPassword,
        },
      });
      
      // Verify the connection
      await transporter.verify();
      
      return { success: true, message: "Gmail connection successful" };
    } catch (error: any) {
      console.error("Gmail connection test failed:", error);
      return { 
        success: false, 
        message: error.message || "Failed to connect to Gmail. Please check your credentials." 
      };
    }
  },
});
