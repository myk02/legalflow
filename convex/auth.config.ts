export default {
  providers: [
    {
      domain:
        process.env.CLERK_FRONTEND_API_URL ??
        "https://ample-gnat-48.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
};
