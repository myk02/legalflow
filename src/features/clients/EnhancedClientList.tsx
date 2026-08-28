import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { LegalToolbar } from "@/components/layout/LegalToolbar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Users, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, MotionConfig, type Variants } from "framer-motion";

type Client = Doc<"clients">;

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "·";

const healthSlug = (health: string) => health.toLowerCase().replace(/\s+/g, "-");

export default function EnhancedClientList() {
  const [search, setSearch] = useState("");
  const [filterHealth, setFilterHealth] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const clients = useQuery(api.clients.list, {});
  const matters = useQuery(api.matters.getAll, {});
  const invoices = useQuery(api.invoices.list, {});

  const healthLabel = (client: Client) => {
    let score = 50;
    const clientMatters = matters?.filter((m) => m.clientId === client._id) || [];
    const clientInvoices = invoices?.filter((i) => i.clientId === client._id) || [];
    score += Math.min(clientMatters.filter((m) => m.status === "active").length * 15, 30);
    const overdue = clientInvoices.filter((i) => i.status !== "paid" && i.dueDate && i.dueDate < Date.now());
    score -= overdue.length * 10;
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    return "At risk";
  };

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    let list = clients.filter((client) => {
      const q = search.toLowerCase();
      const matches =
        !q ||
        client.name.toLowerCase().includes(q) ||
        client.email?.toLowerCase().includes(q) ||
        client.company?.toLowerCase().includes(q);
      if (!matches) return false;
      if (filterHealth !== "all" && healthLabel(client).toLowerCase() !== filterHealth) return false;
      return true;
    });
    if (sortBy === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => b._creationTime - a._creationTime);
    return list;
  }, [clients, search, filterHealth, sortBy, matters, invoices]);

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Clients"
      description={`${filteredClients.length} client${filteredClients.length === 1 ? "" : "s"}`}
      icon={Users}
      action={{ label: "+ New Client", href: "/clients/new" }}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          <motion.div variants={itemVariants}>
            <LegalToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search clients…">
              <Select value={filterHealth} onValueChange={setFilterHealth}>
                <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
                  <SelectValue placeholder="Health" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="excellent">Excellent</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="at risk">At risk</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="date">Newest</SelectItem>
                </SelectContent>
              </Select>
              <div className="legal-tabs-minimal">
                <button type="button" data-active={viewMode === "list"} onClick={() => setViewMode("list")}>
                  List
                </button>
                <button type="button" data-active={viewMode === "grid"} onClick={() => setViewMode("grid")}>
                  Grid
                </button>
              </div>
            </LegalToolbar>
          </motion.div>

          {filteredClients.length === 0 ? (
            <motion.section variants={itemVariants} className="legal-panel legal-panel--static legal-empty">
              <Users className="h-10 w-10 mx-auto mb-2 opacity-25" style={{ color: "var(--color-accent)" }} />
              <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>
                No clients yet
              </p>
              <Button className="legal-btn-primary border-0 mt-4" asChild>
                <Link to="/clients/new">Add client</Link>
              </Button>
            </motion.section>
          ) : viewMode === "list" ? (
            <motion.section variants={itemVariants} className="legal-panel legal-panel--static legal-list-panel">
              <ul className="legal-list">
                {filteredClients.map((client) => (
                  <li key={client._id}>
                    <ClientRow
                      client={client}
                      health={healthLabel(client)}
                      matters={matters}
                    />
                  </li>
                ))}
              </ul>
            </motion.section>
          ) : (
            <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredClients.map((client) => (
                <ClientTile key={client._id} client={client} health={healthLabel(client)} />
              ))}
            </motion.div>
          )}
        </motion.div>
      </MotionConfig>
    </LegalPageShell>
  );
}

function ClientRow({
  client,
  health,
  matters,
}: {
  client: Client;
  health: string;
  matters?: Doc<"matters">[] | null;
}) {
  const matterCount = matters?.filter((m) => m.clientId === client._id).length ?? 0;
  return (
    <Link
      to={`/clients/${client._id}`}
      className={`legal-list-row group cl-row--${healthSlug(health)}`}
    >
      <span className="cl-avatar" aria-hidden>
        {initialsOf(client.name)}
      </span>
      <span className="flex-1 min-w-0">
        <span className="legal-list-row-title block">{client.name}</span>
        <span className="legal-list-row-meta block mt-0.5">
          {client.email || client.phone || "No contact"}
          {matterCount > 0 ? ` · ${matterCount} matter${matterCount === 1 ? "" : "s"}` : ""}
        </span>
      </span>
      <span className="flex items-center gap-2 shrink-0">
        <span className={`cl-health cl-health--${healthSlug(health)}`}>{health}</span>
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: "var(--color-accent)" }} />
      </span>
    </Link>
  );
}

function ClientTile({ client, health }: { client: Client; health: string }) {
  return (
    <Link to={`/clients/${client._id}`} className="block h-full focus-visible:outline-none">
      <article className={`mx-tile h-full cl-tile--${healthSlug(health)}`}>
        <div className="flex items-start justify-between gap-2.5">
          <span className="cl-avatar cl-avatar--lg" aria-hidden>
            {initialsOf(client.name)}
          </span>
          <span className={`cl-health cl-health--${healthSlug(health)} shrink-0`}>{health}</span>
        </div>
        <p className="mx-tile-title mt-3">{client.name}</p>
        <p className="cl-sub">{client.email || client.company || "—"}</p>
      </article>
    </Link>
  );
}
