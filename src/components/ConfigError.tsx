import { invalidConfig } from "@/lib/config";

const ConfigError = () => {
  const invalid = Object.entries(invalidConfig)
    .filter(([, isInvalid]) => isInvalid)
    .map(([name]) => name);

  return (
    <div className="min-h-screen grid place-items-center p-6 bg-background">
      <div className="max-w-md w-full space-y-2 text-center">
        <h1 className="text-xl font-semibold">Configuration required</h1>
        <p className="text-sm text-muted-foreground">
          Missing or invalid environment variables:
        </p>
        <div className="text-sm font-mono p-2 rounded-lg border bg-card">
          {invalid.join(", ") || "None"}
        </div>
        <p className="text-sm text-muted-foreground">
          Please set real values in your .env.local and restart the app.
        </p>
      </div>
    </div>
  );
};

export default ConfigError;
