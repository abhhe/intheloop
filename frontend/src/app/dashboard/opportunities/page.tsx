"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, Info, Search, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { opportunitiesApi } from "@/lib/api-client";
import type { OpportunityItem } from "@/types/careeros";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";

export default function OpportunitiesPage() {
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOpportunities = async (typeFilter: string, q?: string) => {
    setError(null);
    try {
      const data = await opportunitiesApi.list(typeFilter, q);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load opportunities.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    opportunitiesApi
      .list(filter, searchQuery)
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load opportunities.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, searchQuery]);

  const handleToggleSave = async (opp: OpportunityItem) => {
    setUpdatingId(opp.id);
    setError(null);
    try {
      if (opp.application_status) {
        await opportunitiesApi.removeStatus(opp.id);
      } else {
        await opportunitiesApi.updateStatus(opp.id, { status: "saved" });
      }
      await loadOpportunities(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update opportunity status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkApplied = async (opp: OpportunityItem) => {
    setUpdatingId(opp.id);
    setError(null);
    try {
      await opportunitiesApi.updateStatus(opp.id, { status: "applied" });
      await loadOpportunities(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update application status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ModuleHeader
          title="Opportunities"
          description="Discover hackathons, coding competitions, workshops, and student internships."
        />

        <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs sm:text-sm text-indigo-950">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" aria-hidden="true" />
          <span>
            <strong>Catalog Transparency:</strong> Saving and application tracking are persisted in
            the database. Listings marked <em>Sample Catalog</em> are development seed entries until
            external opportunity feeds are connected.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { label: "All", value: "all" },
              { label: "Hackathons", value: "hackathon" },
              { label: "Internships", value: "internship" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  filter === tab.value
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search opportunities by title, organization, or location"
              placeholder="Search opportunities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {loading && <LoadingState label="Loading opportunities..." />}
        {error && <ErrorBanner message={error} />}

        {!loading && items.length === 0 && (
          <EmptyState
            icon={<Trophy className="h-5 w-5" />}
            title="No opportunities found"
            description="No opportunities match the selected filter."
          />
        )}

        {!loading && items.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {items.map((opp) => (
              <Card key={opp.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="indigo">{opp.opportunity_type}</Badge>
                      {opp.is_demo && <Badge tone="demo">Sample Catalog</Badge>}
                    </div>
                    {opp.application_status && (
                      <Badge tone="emerald">Status: {opp.application_status}</Badge>
                    )}
                  </div>
                  <CardTitle className="mt-3 flex items-start gap-2">
                    <Trophy className="h-4 w-4 text-indigo-600 shrink-0 mt-1" />
                    <span>{opp.title}</span>
                  </CardTitle>
                  <CardDescription>
                    {opp.organization} • {opp.location}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {opp.eligibility_summary && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {opp.eligibility_summary}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {opp.source_url ? (
                      <a
                        href={opp.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        Official Page
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">No external link</span>
                    )}

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={opp.application_status ? "secondary" : "outline"}
                        loading={updatingId === opp.id}
                        onClick={() => handleToggleSave(opp)}
                      >
                        {opp.application_status ? "Remove" : "Save"}
                      </Button>
                      {opp.application_status !== "applied" && (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={updatingId === opp.id}
                          onClick={() => handleMarkApplied(opp)}
                        >
                          Mark Applied
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
