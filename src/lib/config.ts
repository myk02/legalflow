export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';
export const convexUrl = import.meta.env.VITE_CONVEX_URL || '';

const placeholderPatterns = [
  "your_key_here",
  "your-project",
  "dummy",
  "placeholder",
];

const isPlaceholder = (value: string) =>
  placeholderPatterns.some((pattern) => value.toLowerCase().includes(pattern));

export const invalidConfig = {
  VITE_CLERK_PUBLISHABLE_KEY:
    !clerkPublishableKey ||
    isPlaceholder(clerkPublishableKey) ||
    !/^pk_(test|live)_/.test(clerkPublishableKey),
  VITE_CONVEX_URL:
    !convexUrl ||
    isPlaceholder(convexUrl) ||
    !/^https:\/\/.+\.convex\.cloud$/.test(convexUrl),
};

export const hasValidConfig = !Object.values(invalidConfig).some(Boolean);
