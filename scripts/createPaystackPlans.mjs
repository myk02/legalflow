#!/usr/bin/env node
/**
 * Creates the LegalFlow Pro subscription plans on Paystack.
 *
 * Usage:
 *   PAYSTACK_SECRET_KEY=sk_live_xxx node scripts/createPaystackPlans.mjs
 *   node scripts/createPaystackPlans.mjs --key=sk_live_xxx
 *
 * Plans created (Kenyan Shilling):
 *   - LegalFlow Pro Monthly : KES 1,500 every month
 *   - LegalFlow Pro Annual  : KES 12,000 every year
 *
 * After running, store the printed plan codes in Convex:
 *   npx convex env set PAYSTACK_MONTHLY_PLAN_CODE PLN_xxx
 *   npx convex env set PAYSTACK_YEARLY_PLAN_CODE PLN_xxx
 */

const MONTHLY_AMOUNT_KES = 1500;
const YEARLY_AMOUNT_KES = 12000;

const args = process.argv.slice(2);
const argKey = args.find((a) => a.startsWith("--key="));
const secretKey = process.env.PAYSTACK_SECRET_KEY || (argKey ? argKey.split("=")[1] : "");

if (!secretKey) {
  console.error("Error: provide your secret key via PAYSTACK_SECRET_KEY env var or --key=<sk_live_...|sk_test_...>");
  process.exit(1);
}

const domain = secretKey.startsWith("sk_live") ? "LIVE" : "TEST";
console.log(`Creating plans on Paystack (${domain})...\n`);

async function createPlan(name, interval, amountKes) {
  const response = await fetch("https://api.paystack.co/plan", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      interval,
      amount: amountKes * 100,
      currency: "KES",
      send_invoices: true,
      send_sms: true,
    }),
  });

  const json = await response.json().catch(() => null);
  if (!json || json.status !== true) {
    throw new Error(`Failed to create "${name}": ${(json && json.message) || `HTTP ${response.status}`}`);
  }
  return json.data;
}

async function main() {
  const results = [];
  results.push(["Monthly", await createPlan("LegalFlow Pro Monthly", "monthly", MONTHLY_AMOUNT_KES)]);
  results.push(["Annual", await createPlan("LegalFlow Pro Annual", "annually", YEARLY_AMOUNT_KES)]);

  console.log("Plans created successfully:\n");
  for (const [label, plan] of results) {
    console.log(`  ${label}: ${plan.name}`);
    console.log(`    plan_code : ${plan.plan_code}`);
    console.log(`    amount    : ${plan.amount} KES subunits (${plan.amount / 100} KES)`);
    console.log(`    interval  : ${plan.interval}\n`);
  }

  const monthly = results[0][1].plan_code;
  const yearly = results[1][1].plan_code;

  console.log("Next steps — run these commands:\n");
  console.log(`  npx convex env set PAYSTACK_MONTHLY_PLAN_CODE ${monthly}`);
  console.log(`  npx convex env set PAYSTACK_YEARLY_PLAN_CODE ${yearly}`);
  console.log("\nAlso make sure these are already set:");
  console.log("  npx convex env set PAYSTACK_SECRET_KEY sk_live_...");
  console.log("  npx convex env set PAYSTACK_PUBLIC_KEY pk_live_...");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
