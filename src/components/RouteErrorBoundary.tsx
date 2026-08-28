import { Component, ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  reloadKey: number;
}

const isChunkLoadError = (error?: Error) =>
  Boolean(
    error &&
      (/Failed to fetch dynamically imported module/i.test(error.message) ||
        /Importing a module script failed/i.test(error.message) ||
        /Loading CSS chunk/i.test(error.message))
  );

/**
 * Per-route error boundary: keeps the app shell (sidebar/header) alive when a
 * single page crashes, and recovers from stale-chunk errors after deploys by
 * remounting the route (full reload only when the chunk itself is missing).
 */
class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, reloadKey: 0 };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Route crashed:", error, errorInfo.componentStack);
  }

  handleRetry = () => {
    if (isChunkLoadError(this.state.error)) {
      window.location.reload();
      return;
    }
    this.setState((prev) => ({
      hasError: false,
      error: undefined,
      reloadKey: prev.reloadKey + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      const chunk = isChunkLoadError(this.state.error);
      return (
        <div className="flex items-center justify-center min-h-[60vh] p-6">
          <div className="legal-panel legal-panel--static p-6 max-w-md text-center">
            <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-amber-500" />
            <h2 className="text-base font-semibold">
              {chunk ? "Update detected" : "This page hit a snag"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {chunk
                ? "A new version of the app is available. Reload to continue."
                : "Something went wrong while rendering this page. The rest of the app still works."}
            </p>
            <Button onClick={this.handleRetry} className="mt-4" size="sm">
              <RotateCcw className="h-4 w-4 mr-1.5" />
              {chunk ? "Reload now" : "Try again"}
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div key={this.state.reloadKey} className="contents">
        {this.props.children}
      </div>
    );
  }
}

export default RouteErrorBoundary;
