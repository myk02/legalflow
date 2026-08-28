import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RefreshCw, X } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";

export function PWAUpdateNotification() {
  const {
    needRefresh: [showUpdate, setShowUpdate],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      setInterval(() => {
        registration.update();
      }, 30 * 60 * 1000);
    },
  });

  const handleDismiss = () => {
    setShowUpdate(false);
  };

  if (!showUpdate) {
    return null;
  }

  return (
    <div className="fixed top-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
      <Alert className="relative shadow-lg border-blue-500/50 bg-blue-50 dark:bg-blue-950">
        <RefreshCw className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertTitle className="pr-8 text-blue-900 dark:text-blue-100">
          Update Available
        </AlertTitle>
        <AlertDescription className="mt-2 text-blue-800 dark:text-blue-200">
          A new version of LegalFlow is available. Update now to get the latest features and improvements.
        </AlertDescription>
        
        <div className="mt-4 flex gap-2">
          <Button 
            size="sm" 
            onClick={() => updateServiceWorker(true)}
            className="flex-1"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Update Now
          </Button>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={handleDismiss}
          >
            Later
          </Button>
        </div>

        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 p-1 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-sm transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </Alert>
    </div>
  );
}
