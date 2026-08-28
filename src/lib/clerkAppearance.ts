import { dark } from "@clerk/themes";

export const createClerkAppearance = (resolvedTheme: "light" | "dark") => {
  const isDark = resolvedTheme === "dark";

  return {
    baseTheme: isDark ? dark : undefined,
    variables: {
      colorPrimary: "#C8A951",
      colorBackground: isDark ? "#0a0a0a" : "#ffffff",
      colorText: isDark ? "#ededed" : "#1a1a1a",
      colorTextSecondary: isDark ? "#a1a1aa" : "#71717a",
      colorInputBackground: isDark ? "#121212" : "#ffffff",
      colorInputText: isDark ? "#ededed" : "#1a1a1a",
      borderRadius: "0.5rem",
      fontFamily: '"DM Sans", system-ui, sans-serif',
      zIndices: {
        modal: "99998",
        dropdown: "99999",
      },
    },
    elements: {
      rootBox: "clerk-root-box",
      modalBackdrop: "clerk-modal-backdrop",
      modalContent:
        "clerk-modal-content fixed left-1/2 top-1/2 z-[99999] w-[calc(100vw-2rem)] max-w-[28rem] -translate-x-1/2 -translate-y-1/2 max-h-[min(90dvh,calc(100vh-2rem))] overflow-y-auto rounded-lg",
      modalCloseButton: "clerk-modal-close",
      card: `clerk-card border shadow-2xl w-full ${isDark ? "border-[#262626] bg-[#0a0a0a]" : "border-gray-200 bg-white"}`,
      headerTitle: "text-xl font-semibold tracking-tight",
      headerSubtitle: `text-sm ${isDark ? "text-[#a1a1aa]" : "text-[#71717a]"}`,
      formButtonPrimary:
        `font-medium ${isDark ? "bg-[#ededed] text-[#0a0a0a] hover:bg-white" : "bg-[#1a1a1a] text-white hover:bg-gray-800"}`,
      formFieldLabel: `text-xs font-medium ${isDark ? "text-[#a1a1aa]" : "text-[#71717a]"}`,
      formFieldInput:
        `${isDark ? "bg-[#121212] border-[#262626] text-[#ededed]" : "bg-white border-gray-300 text-[#1a1a1a]"} focus:border-[#C8A951] focus:ring-[#C8A951]/20`,
      formFieldAction: "text-[#C8A951] hover:text-[#D9BE6B]",
      formFieldErrorText: "text-[#f87171]",
      formFieldSuccessText: "text-[#4ade80]",
      footerActionLink: "text-[#C8A951] hover:text-[#D9BE6B]",
      footerActionText: `${isDark ? "text-[#a1a1aa]" : "text-[#71717a]"}`,
      socialButtonsBlockButton:
        `${isDark ? "border-[#262626] bg-[#121212] hover:bg-[#1f1f1f] text-[#ededed]" : "border-gray-300 bg-white hover:bg-gray-50 text-[#1a1a1a]"}`,
      socialButtonsBlockButtonText: `${isDark ? "text-[#ededed]" : "text-[#1a1a1a]"}`,
      dividerLine: `${isDark ? "bg-[#262626]" : "bg-gray-200"}`,
      dividerText: `${isDark ? "text-[#a1a1aa]" : "text-[#71717a]"}`,
      identityPreviewText: `${isDark ? "text-[#ededed]" : "text-[#1a1a1a]"}`,
      identityPreviewEditButton: "text-[#C8A951] hover:text-[#D9BE6B]",
      otpCodeFieldInput: `${isDark ? "bg-[#121212] border-[#262626] text-[#ededed]" : "bg-white border-gray-300 text-[#1a1a1a]"}`,
      formResendCodeLink: "text-[#C8A951] hover:text-[#D9BE6B]",
    },
  };
};
