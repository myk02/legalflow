import { useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Settings } from "lucide-react";
import { ReactNode, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface AIFeatureGuardProps {
    children: ReactNode;
    fallback?: ReactNode;
    showWarning?: boolean;
}

export const AIFeatureGuard = ({
    children,
    fallback,
    showWarning = true
}: AIFeatureGuardProps) => {
    const navigate = useNavigate();
    const getAiStatus = useAction(api.ai.configStatus.getStatus);
    const [isConfigured, setIsConfigured] = useState<boolean | null>(null);

    useEffect(() => {
        let cancelled = false;

        getAiStatus({})
            .then((status) => {
                if (!cancelled) {
                    setIsConfigured(status.isConfigured);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setIsConfigured(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [getAiStatus]);

    if (isConfigured === null) {
        return null;
    }

    if (isConfigured) {
        return <>{children}</>;
    }

    if (fallback) {
        return <>{fallback}</>;
    }

    if (!showWarning) {
        return null;
    }

    return (
        <Alert variant="destructive" className="my-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>AI Features Unavailable</AlertTitle>
            <AlertDescription className="flex flex-col gap-2">
                <p>
                    OpenRouter or OpenAI API keys are not configured on the server. AI-powered features are currently disabled.
                </p>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="w-fit" onClick={() => navigate("/settings/integrations")}>
                        <Settings className="h-3 w-3 mr-2" />
                        Configure Settings
                    </Button>
                </div>
            </AlertDescription>
        </Alert>
    );
};
