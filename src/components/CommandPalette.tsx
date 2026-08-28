import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useUser } from "@clerk/clerk-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Home,
  Users,
  Briefcase,
  FileText,
  Clock,
  DollarSign,
  Calendar,
  Settings,
  BarChart3,
  Plus,
  Search,
  TrendingUp,
  History,
} from "lucide-react";

const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const { isSignedIn } = useUser();
  
  // Use global search for all entities
  const searchResults = useQuery(
    api.search.globalSearch,
    isSignedIn && searchTerm.length >= 2 ? { query: searchTerm, limit: 10 } : "skip"
  );
  
  const suggestions = useQuery(api.search.navigationSuggestions, isSignedIn ? {} : "skip");
  const userPrefs = useQuery(api.userPreferences.get, isSignedIn ? {} : "skip");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "/") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command: () => void) => {
    setOpen(false);
    command();
  };

  // Icon mapping for search results
  const getIconForType = (type: string) => {
    switch (type) {
      case "matter":
        return Briefcase;
      case "client":
        return Users;
      case "document":
        return FileText;
      case "task":
        return Clock;
      default:
        return Search;
    }
  };

  if (!isSignedIn) {
    return null;
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput 
        placeholder="Type a command or search clients, matters..." 
        className="h-12"
        value={searchTerm}
        onValueChange={setSearchTerm}
      />
      <CommandList className="max-h-[500px]">
        <CommandEmpty className="py-4 text-center text-sm text-muted-foreground">
          No results found. Try searching for clients, matters, or use quick actions.
        </CommandEmpty>

        {/* Search Results - Show when user is typing */}
        {searchTerm.length >= 2 && searchResults && searchResults.length > 0 && (
          <>
            <CommandGroup heading="Search Results" className="[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
              {searchResults.map((result) => {
                const Icon = getIconForType(result.type);
                return (
                  <CommandItem
                    key={result.id}
                    onSelect={() => runCommand(() => navigate(result.url))}
                    className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    <div className="flex flex-col flex-1">
                      <span>{result.title}</span>
                      <span className="text-xs text-muted-foreground">{result.subtitle}</span>
                    </div>
                    <span className="text-xs text-muted-foreground capitalize ml-2">
                      {result.type}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Show navigation only when not searching */}
        {searchTerm.length < 2 && (
          <CommandGroup heading="Navigation" className="[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
          <CommandItem
            onSelect={() => runCommand(() => navigate("/"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <Home className="mr-2 h-4 w-4" />
            <span>Dashboard</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/clients"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <Users className="mr-2 h-4 w-4" />
            <span>Clients</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/matters"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <Briefcase className="mr-2 h-4 w-4" />
            <span>Matters</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/documents"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <FileText className="mr-2 h-4 w-4" />
            <span>Documents</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/billing"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <Clock className="mr-2 h-4 w-4" />
            <span>Time Entry</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/billing"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <DollarSign className="mr-2 h-4 w-4" />
            <span>Billing</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/calendar"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <Calendar className="mr-2 h-4 w-4" />
            <span>Calendar</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/reports"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            <span>Reports</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/settings"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
          >
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </CommandItem>
        </CommandGroup>
        )}

        {searchTerm.length < 2 && <CommandSeparator className="my-2" />}

        {searchTerm.length < 2 && (
        <CommandGroup heading="Quick Actions" className="[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
          <CommandItem
            onSelect={() => runCommand(() => navigate("/clients/new"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-success/10 data-[selected=true]:text-success"
          >
            <Plus className="mr-2 h-4 w-4" />
            <span>New Client</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/matters/new"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-success/10 data-[selected=true]:text-success"
          >
            <Plus className="mr-2 h-4 w-4" />
            <span>New Matter</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => navigate("/billing"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-success/10 data-[selected=true]:text-success"
          >
            <Plus className="mr-2 h-4 w-4" />
            <span>Log Time</span>
          </CommandItem>
        </CommandGroup>
        )}

        {searchTerm.length < 2 && <CommandSeparator className="my-2" />}

        {/* Favorites */}
        {userPrefs?.favorites && userPrefs.favorites.length > 0 && (
          <>
            <CommandGroup heading="? Favorites" className="[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
              {userPrefs.favorites.slice(0, 5).map((favorite) => {
                const icon = favorite.itemType === "matter" ? Briefcase : favorite.itemType === "client" ? Users : History;
                const Icon = icon;
                const route = 
                  favorite.itemType === "matter" ? `/matters/${favorite.itemId}` :
                  favorite.itemType === "client" ? `/clients/${favorite.itemId}` :
                  "/documents";

                return (
                  <CommandItem
                    key={`fav-${favorite.itemType}-${favorite.itemId}`}
                    onSelect={() => runCommand(() => navigate(route))}
                    className="rounded-lg my-0.5 data-[selected=true]:bg-yellow-500/10 data-[selected=true]:text-yellow-500"
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    <div className="flex flex-col">
                      <span>{favorite.itemTitle}</span>
                      <span className="text-xs text-muted-foreground capitalize">{favorite.itemType}</span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator className="my-2" />
          </>
        )}

        {/* Recent Items */}
        {userPrefs?.recentItems && userPrefs.recentItems.length > 0 && (
          <>
            <CommandGroup heading="?? Recent" className="[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
              {userPrefs.recentItems.slice(0, 5).map((item) => {
                const icon = item.itemType === "matter" ? Briefcase : item.itemType === "client" ? Users : History;
                const Icon = icon;
                const route = 
                  item.itemType === "matter" ? `/matters/${item.itemId}` :
                  item.itemType === "client" ? `/clients/${item.itemId}` :
                  "/documents";

                return (
                  <CommandItem
                    key={`recent-${item.itemType}-${item.itemId}`}
                    onSelect={() => runCommand(() => navigate(route))}
                    className="rounded-lg my-0.5 data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    <div className="flex flex-col">
                      <span>{item.itemTitle}</span>
                      <span className="text-xs text-muted-foreground capitalize">{item.itemType}</span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator className="my-2" />
          </>
        )}

        <CommandGroup heading="Global Search" className="[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
          <CommandItem 
            onSelect={() => runCommand(() => navigate("/search"))}
            className="rounded-lg my-0.5 data-[selected=true]:bg-info/10 data-[selected=true]:text-info"
          >
            <Search className="mr-2 h-4 w-4" />
            <span>Advanced search for "{searchTerm || "everything"}"</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};

export default CommandPalette;
