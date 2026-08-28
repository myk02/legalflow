import { useState, useEffect } from "react";

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("legalflow_cookie_consent");
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = () => {
    localStorage.setItem("legalflow_cookie_consent", "accepted");
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem("legalflow_cookie_consent", "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[9999] border-t border-border bg-background/95 backdrop-blur-sm p-2 shadow-lg">
      <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground max-w-2xl">
          LegalFlow uses essential cookies to operate. We also use non-essential cookies to analyze traffic and improve your experience. You can choose which cookies to accept.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={decline}
            className="h-9 rounded-md border border-border px-4 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={accept}
            className="h-9 rounded-md bg-foreground px-4 text-xs font-medium text-background hover:bg-foreground/90 transition-colors"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
