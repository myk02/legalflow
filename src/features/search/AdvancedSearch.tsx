import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { Search, X, FileText, Users, Briefcase, CheckSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function AdvancedSearch() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [entityTypes, setEntityTypes] = useState<string[]>(["matters", "clients", "documents", "tasks"]);

  const results = useQuery(
    api.search.globalSearch,
    searchQuery.length >= 2 ? { query: searchQuery, limit: 50 } : "skip"
  );

  const filteredResults = useMemo(() => {
    if (!results) return [];
    const allowedTypes = new Set(entityTypes.map((type) => type.replace(/s$/, "")));
    return results.filter((result) => allowedTypes.has(result.type));
  }, [entityTypes, results]);

  const handleEntityTypeToggle = (type: string) => {
    setEntityTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "matter":
        return <Briefcase className="h-4 w-4" />;
      case "client":
        return <Users className="h-4 w-4" />;
      case "document":
        return <FileText className="h-4 w-4" />;
      case "task":
        return <CheckSquare className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const handleResultClick = (result: { type: string; id: string }) => {
    switch (result.type) {
      case "matter":
        navigate(`/matters/${result.id}`);
        break;
      case "client":
        navigate(`/clients/${result.id}`);
        break;
      case "document":
        navigate("/documents");
        break;
      case "task":
        navigate(`/matters?task=${result.id}`);
        break;
    }
  };

  return (
    <LegalPageShell
      title="Search"
      description="Find matters, clients, documents, and tasks"
      icon={Search}
    >
      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardContent className="pt-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
            <Input
              placeholder="Search for anything…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-11"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            {["matters", "clients", "documents", "tasks"].map((type) => (
              <label key={type} className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox
                  checked={entityTypes.includes(type)}
                  onCheckedChange={() => handleEntityTypeToggle(type)}
                />
                <span className="capitalize">{type}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {searchQuery.length >= 2 && (
        <section className="legal-panel legal-panel--static legal-list-panel">
          {filteredResults.length === 0 ? (
            <p className="legal-empty text-sm">No results for &ldquo;{searchQuery}&rdquo;</p>
          ) : (
            <ul className="legal-list">
              {filteredResults.map((result) => (
                <li key={`${result.type}-${result.id}`}>
                  <button
                    type="button"
                    onClick={() => handleResultClick(result)}
                    className="legal-list-row w-full text-left border-0 bg-transparent cursor-pointer"
                  >
                    <span className="opacity-60">{getIcon(result.type)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="legal-list-row-title">{result.title}</p>
                      <p className="legal-list-row-meta">{result.subtitle || result.type}</p>
                    </div>
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      {result.type}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {searchQuery.length > 0 && searchQuery.length < 2 && (
        <p className="text-sm text-center py-4" style={{ color: "var(--color-text-secondary)" }}>
          Type at least 2 characters to search
        </p>
      )}
    </LegalPageShell>
  );
}

export default AdvancedSearch;
