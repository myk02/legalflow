import { dark } from "@clerk/themes";

export const createClerkAppearance = (resolvedTheme: "light" | "dark") => {
  const isDark = resolvedTheme === "dark";

  return {
    baseTheme: isDark ? dark : undefined,
    layout: {
      logoImageUrl: "/favicon.svg",
      logoPlacement: "inside" as const,
      helpPageUrl: "/privacy",
      privacyPageUrl: "/privacy",
      termsPageUrl: "/terms",
    },
    variables: {
      colorPrimary: isDark ? "#ffffff" : "#0a0a0a",
      colorBackground: isDark ? "#0a0a0a" : "#ffffff",
      colorText: isDark ? "#fafafa" : "#18181b",
      colorTextSecondary: isDark ? "#a1a1aa" : "#71717a",
      colorInputBackground: isDark ? "#121212" : "#ffffff",
      colorInputText: isDark ? "#fafafa" : "#18181b",
      colorDanger: "#dc2626",
      colorSuccess: "#16a34a",
      colorWarning: "#d97706",
      borderRadius: "0px",
      fontFamily: '"DM Sans", system-ui, sans-serif',
      fontFamilyButtons: '"DM Sans", system-ui, sans-serif',
      spacingUnit: "0.75rem",
      zIndices: {
        modal: "99998",
        dropdown: "99999",
      },
    },
    elements: {
      // root
      rootBox: "clerk-root-box font-[DM_Sans]",
      modalBackdrop: "clerk-modal-backdrop",
      modalContent:
        "clerk-modal-content flex min-h-dvh items-center justify-center p-3 sm:p-4",
      modalCloseButton:
        "clerk-modal-close h-7 w-7 rounded-none border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 [&>svg]:h-3.5 [&>svg]:w-3.5",
      cardBox: "w-full max-w-[360px]",
      card: [
        "clerk-card w-full border bg-white shadow-xl max-h-[min(85dvh,520px)] overflow-y-auto",
        isDark
          ? "border-zinc-800 bg-zinc-950 text-zinc-100"
          : "border-zinc-200 bg-white text-zinc-900",
        "rounded-none p-0 overflow-hidden",
      ].join(" "),

      // header — compact
      header: "space-y-2 px-5 pt-5 pb-0 sm:px-6 sm:pt-6",
      headerTitle:
        "font-serif text-[18px] font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-100",
      headerSubtitle:
        "text-xs leading-relaxed text-zinc-600 dark:text-zinc-400",

      // social — compact
      socialButtonsBlockButton: [
        "h-9 rounded-none border text-[13px] font-medium transition-colors",
        isDark
          ? "border-zinc-800 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 hover:border-zinc-700"
          : "border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50",
      ].join(" "),
      socialButtonsBlockButtonText: "text-[13px] font-medium",
      socialButtonsBlockButtonArrow: "text-zinc-400",
      socialButtonsProviderIcon: "h-3.5 w-3.5",

      // divider
      dividerLine: isDark ? "bg-zinc-800" : "bg-zinc-200",
      dividerText: "bg-white px-3 text-xs font-medium uppercase tracking-widest text-zinc-500 dark:bg-zinc-950 dark:text-zinc-500",

      // form — compact
      form: "px-5 pb-5 sm:px-6 sm:pb-6 gap-3",
      formFieldRow: "gap-2.5",
      formFieldLabel:
        "text-xs font-medium text-zinc-700 dark:text-zinc-300",
      formFieldLabelRow: "mb-1",
      formFieldInput: [
        "h-9 rounded-none border bg-white px-2.5 text-[13px] transition-colors placeholder:text-zinc-400 focus:outline-none focus:ring-1",
        isDark
          ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus:border-amber-600/50 focus:ring-amber-600/20"
          : "border-zinc-300 bg-white text-zinc-900 focus:border-zinc-900 focus:ring-zinc-900/10",
      ].join(" "),
      formFieldInputShowPasswordButton:
        "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400",
      formFieldAction:
        "text-xs font-medium text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300",
      formFieldErrorText: "text-xs leading-relaxed text-red-600 dark:text-red-400",
      formFieldSuccessText: "text-xs text-emerald-600",
      formFieldHintText: "text-xs text-zinc-500",

      // primary button — compact
      formButtonPrimary: [
        "h-9 rounded-none text-[13px] font-medium shadow-sm transition-colors",
        isDark
          ? "bg-white text-zinc-900 hover:bg-zinc-100 focus:ring-2 focus:ring-white/20"
          : "bg-zinc-900 text-white hover:bg-black focus:ring-2 focus:ring-zinc-900/20",
      ].join(" "),
      formButtonReset:
        "h-9 rounded-none border text-[13px] font-medium " +
        (isDark
          ? "border-zinc-800 bg-transparent text-zinc-300 hover:bg-zinc-900"
          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"),

      // footer — compact
      footer: [
        "border-t px-5 py-3 sm:px-6",
        isDark ? "border-zinc-800 bg-zinc-900/50" : "border-zinc-100 bg-zinc-50/70",
      ].join(" "),
      footerAction: "gap-1",
      footerActionText: "text-xs text-zinc-600 dark:text-zinc-400",
      footerActionLink:
        "text-xs font-medium text-amber-700 underline decoration-amber-700/20 underline-offset-4 hover:text-amber-800 hover:decoration-amber-700/40 dark:text-amber-400 dark:decoration-amber-400/20",

      // identity — compact
      identityPreview: [
        "rounded-none border px-3 py-2",
        isDark ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-zinc-50",
      ].join(" "),
      identityPreviewText: "text-xs font-medium",
      identityPreviewEditButton:
        "text-amber-700 hover:text-amber-800 dark:text-amber-400",
      identityPreviewEditButtonIcon: "h-3 w-3",

      // otp — compact
      otpCodeFieldInput: [
        "h-9 w-9 rounded-none border text-center text-[13px] font-medium",
        isDark
          ? "border-zinc-800 bg-zinc-900 text-white focus:border-white focus:ring-white/10"
          : "border-zinc-300 bg-white text-zinc-900 focus:border-zinc-900 focus:ring-zinc-900/10",
      ].join(" "),
      formResendCodeLink:
        "text-xs font-medium text-amber-700 hover:text-amber-800 dark:text-amber-400",

      // user button etc (not used but styled)
      userButtonPopoverCard:
        "rounded-none border shadow-xl " +
        (isDark ? "border-zinc-800 bg-zinc-950" : "border-zinc-200 bg-white"),
      userButtonPopoverActionButton:
        "rounded-none text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900",
    },
  };
};
