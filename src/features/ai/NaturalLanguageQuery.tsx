import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Loader2, ArrowRight, TrendingUp, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";

const DEFAULT_SUGGESTIONS = [
  "Show overdue matters",
  "What's my revenue this month?",
  "List at-risk clients",
  "Show today's appointments",
];

export function NaturalLanguageQuery({
  suggestions = DEFAULT_SUGGESTIONS,
}: {
  suggestions?: string[];
}) {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  
  const parseQuery = useAction(api.aiAgent.naturalLanguage.parseQuery);

  const runQuery = async (q: string) => {
    if (!q.trim()) return;

    setIsLoading(true);
    try {
      const response = await parseQuery({ query: q });
      setResult(response);
    } catch (error) {
      setResult({
        type: "error",
        message: "Something went wrong. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuery = () => runQuery(query);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isLoading) {
      handleQuery();
    }
  };

  return (
    <div className="space-y-2">
      {/* Query Input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Try &quot;Show me overdue matters&quot; or &quot;What's my revenue this month?&quot;"
            className="pl-10"
            disabled={isLoading}
          />
        </div>
        <Button
          className="legal-btn-primary border-0"
          onClick={handleQuery}
          disabled={isLoading || !query.trim()}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            "Ask"
          )}
        </Button>
      </div>

      {/* Quick Suggestions — click to ask instantly */}
      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-muted-foreground">Try:</span>
        {suggestions.map((suggestion) => (
          <Button
            key={suggestion}
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => {
              setQuery(suggestion);
              runQuery(suggestion);
            }}
            className="text-xs h-7"
          >
            {suggestion}
          </Button>
        ))}
      </div>

      {/* Result Display */}
      {result && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              {result.title || "Results"}
              {result.count && (
                <Badge variant="default">{result.count} items</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {result.type === "error" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{result.message}</p>
                {result.suggestions && (
                  <div className="space-y-1 mt-3">
                    <p className="text-xs font-medium">Suggestions:</p>
                    {result.suggestions.map((s: string, i: number) => (
                      <Button
                        key={i}
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setQuery(s);
                          setResult(null);
                        }}
                        className="w-full justify-start text-xs h-8"
                      >
                        <ArrowRight className="h-3 w-3 mr-2" />
                        {s}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {result.type === "metric" && (
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="legal-stat-value">{result.value}</span>
                  {result.change && (
                    result.change === "up" ? (
                      <TrendingUp className="h-5 w-5 text-green-500" />
                    ) : (
                      <TrendingDown className="h-5 w-5 text-red-500" />
                    )
                  )}
                </div>
                {result.description && (
                  <p className="text-sm text-muted-foreground">{result.description}</p>
                )}
                {result.action && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={result.action.link}>{result.action.label}</Link>
                  </Button>
                )}
              </div>
            )}

            {result.type === "list" && (
              <div className="space-y-2">
                {result.items && result.items.length > 0 ? (
                  <>
                    <div className="space-y-1">
                      {result.items.slice(0, 5).map((item: any, i: number) => (
                        <div
                          key={item.id ?? i}
                          className="p-2 rounded border bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-medium truncate">
                              {item.title || item.name}
                            </div>
                            {item.status && (
                              <Badge variant="outline" className="shrink-0 px-1.5 text-[10px] capitalize">
                                {item.status}
                              </Badge>
                            )}
                          </div>
                          {item.subtitle && (
                            <div className="text-xs text-muted-foreground mt-0.5">{item.subtitle}</div>
                          )}
                        </div>
                      ))}
                    </div>
                    {result.count > 5 && (
                      <p className="text-xs text-muted-foreground">
                        ...and {result.count - 5} more
                      </p>
                    )}
                    {result.action && (
                      <Button variant="outline" size="sm" asChild className="w-full mt-2">
                        <Link to={result.action.link}>
                          {result.action.label}
                          <ArrowRight className="h-3 w-3 ml-2" />
                        </Link>
                      </Button>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">No items found.</p>
                )}
              </div>
            )}

            {result.type === "navigate" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{result.title}</p>
                <Button variant="default" size="sm" asChild>
                  <Link to={result.link}>
                    Go to page
                    <ArrowRight className="h-3 w-3 ml-2" />
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
