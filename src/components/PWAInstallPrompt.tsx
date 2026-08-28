import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Download, X } from "lucide-react";
import { pwaManager } from "@/lib/pwa";

export function PWAInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // Check if we can show the install prompt
    const checkInstallability = () => {
      if (pwaManager.canInstall()) {
        // Don't show immediately, wait a bit for better UX
        setTimeout(() => {
          // Check if user has dismissed it before
          const dismissed = localStorage.getItem('pwa-install-dismissed');
          if (!dismissed) {
            setShowPrompt(true);
          }
        }, 3000); // Wait 3 seconds after page load
      }
    };

    checkInstallability();

    // Listen for the beforeinstallprompt event
    const handler = () => {
      checkInstallability();
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    const accepted = await pwaManager.promptInstall();
    
    if (accepted) {
      setShowPrompt(false);
    }
    
    setIsInstalling(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // Remember dismissal for 7 days
    const dismissedUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
    localStorage.setItem('pwa-install-dismissed', dismissedUntil.toString());
  };

  if (!showPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
      <Alert className="relative shadow-lg border-primary/50">
        <Download className="h-4 w-4" />
        <AlertTitle className="pr-8">Install LegalFlow</AlertTitle>
        <AlertDescription className="mt-2">
          Install our app for a better experience! Access your practice offline, get faster load times, and receive notifications.
        </AlertDescription>
        
        <div className="mt-4 flex gap-2">
          <Button 
            size="sm" 
            onClick={handleInstall}
            disabled={isInstalling}
            className="flex-1"
          >
            {isInstalling ? "Installing..." : "Install App"}
          </Button>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={handleDismiss}
          >
            Maybe Later
          </Button>
        </div>

        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 p-1 hover:bg-muted rounded-sm transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </Alert>
    </div>
  );
}
