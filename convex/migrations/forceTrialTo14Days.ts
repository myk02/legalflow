// "use node" removed - migrations with mutations cannot use Node.js runtime

import { internalMutation } from "../_generated/server";

/**
 * Migration script to force all user trials to be exactly 14 days
 * This ensures consistency across all accounts, including legacy ones
 */
export const forceAllTrialsTo14Days = internalMutation({
  handler: async (ctx) => {
    const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days in milliseconds
    
    console.log("Starting migration: Force all trials to 14 days");
    
    // Fetch all users
    const users = await ctx.db.query("users").collect();
    console.log(`Found ${users.length} users to process`);
    
    let updatedCount = 0;
    let unchangedCount = 0;
    
    for (const user of users) {
      // Calculate what the trial end date should be (14 days from start)
      const correctTrialEndDate = user.trialStartDate + TRIAL_DURATION_MS;
      
      // Check if current trial end date is different from the correct one
      if (user.trialEndDate !== correctTrialEndDate) {
        const oldEndDate = new Date(user.trialEndDate);
        const newEndDate = new Date(correctTrialEndDate);
        const oldDays = Math.round((user.trialEndDate - user.trialStartDate) / (24 * 60 * 60 * 1000));
        
        console.log(`Updating user ${user.email}:`);
        console.log(`  Old trial end: ${oldEndDate.toISOString()} (${oldDays} days)`);
        console.log(`  New trial end: ${newEndDate.toISOString()} (14 days)`);
        
        // Update the user's trial end date
        await ctx.db.patch(user._id, {
          trialEndDate: correctTrialEndDate,
          updatedAt: Date.now(),
        });
        
        updatedCount++;
      } else {
        unchangedCount++;
      }
    }
    
    const summary = {
      totalUsers: users.length,
      updated: updatedCount,
      unchanged: unchangedCount,
      timestamp: new Date().toISOString(),
    };
    
    console.log("Migration complete:");
    console.log(`  Total users: ${summary.totalUsers}`);
    console.log(`  Updated: ${summary.updated}`);
    console.log(`  Unchanged: ${summary.unchanged}`);
    
    return summary;
  },
});

/**
 * Query to check current trial durations before migration
 */
export const checkTrialDurations = internalMutation({
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    
    const report = users.map(user => {
      const durationMs = user.trialEndDate - user.trialStartDate;
      const durationDays = Math.round(durationMs / (24 * 60 * 60 * 1000));
      const now = Date.now();
      const isExpired = now > user.trialEndDate;
      
      return {
        email: user.email,
        name: user.name,
        trialStatus: user.trialStatus,
        subscriptionStatus: user.subscriptionStatus,
        startDate: new Date(user.trialStartDate).toISOString(),
        endDate: new Date(user.trialEndDate).toISOString(),
        durationDays,
        isExpired,
        hasSubscription: user.subscriptionStatus === "active",
      };
    });
    
    console.log("Current trial durations:");
    console.table(report);
    
    return report;
  },
});
