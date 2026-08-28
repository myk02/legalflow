import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WifiOff, Wifi } from "lucide-react";
import { isOnline } from "@/lib/pwa";

export function OfflineIndicator() {
  const [online, setOnline] = useState(isOnline());
  const [showOfflineAlert, setShowOfflineAlert] = useState(false);
  const [showOnlineAlert, setShowOnlineAlert] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      setShowOfflineAlert(false);
      setShowOnlineAlert(true);
      
      // Hide "back online" message after 3 seconds
      setTimeout(() => {
        setShowOnlineAlert(false);
      }, 3000);
    };

    const handleOffline = () => {
      setOnline(false);
      setShowOnlineAlert(false);
      setShowOfflineAlert(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!showOfflineAlert && !showOnlineAlert) {
    return null;
  }

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4">
      {showOfflineAlert && (
        <Alert className="shadow-lg border-yellow-500/50 bg-yellow-50 dark:bg-yellow-950">
          <WifiOff className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
          <AlertDescription className="ml-2 text-yellow-900 dark:text-yellow-100">
            <div className="font-semibold">You're offline</div>
            <div className="text-sm mt-1">
              You can still view cached content and create drafts. Changes will sync when you're back online.
            </div>
          </AlertDescription>
        </Alert>
      )}

      {showOnlineAlert && (
        <Alert className="shadow-lg border-green-500/50 bg-green-50 dark:bg-green-950 animate-in slide-in-from-top-5">
          <Wifi className="h-4 w-4 text-green-600 dark:text-green-400" />
          <AlertDescription className="ml-2 text-green-900 dark:text-green-100 font-semibold">
            You're back online! Syncing your changes...
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
