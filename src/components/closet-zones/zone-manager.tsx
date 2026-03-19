"use client";

import { Layers3, LoaderCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ZoneEditorForm } from "@/components/closet-zones/zone-editor-form";
import { deleteClosetZoneAction, saveClosetZoneAction } from "@/features/closet-zones/actions";
import {
  buildClosetZoneSummaries,
  buildOrganizationSuggestions,
} from "@/features/closet-zones/suggestions";
import type { ClosetZoneFormValues } from "@/features/closet-zones/schemas";
import type { ClosetZoneOption, EditableClothingItem } from "@/features/wardrobe/types";
import { notify } from "@/lib/toast";

type ZoneManagerProps = {
  zones: Array<ClosetZoneOption & { description?: string | null }>;
  items: EditableClothingItem[];
};

export function ZoneManager({ zones, items }: ZoneManagerProps) {
  const router = useRouter();
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [confirmingDeleteZoneId, setConfirmingDeleteZoneId] = useState<string | null>(null);
  const [isSaving, startSaveTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();

  const zoneSummaries = useMemo(
    () => buildClosetZoneSummaries(zones, items),
    [items, zones],
  );
  const suggestions = useMemo(
    () => buildOrganizationSuggestions(zones, items),
    [items, zones],
  );

  const editingZone = zoneSummaries.find((zone) => zone.id === editingZoneId) ?? null;

  async function handleSave(values: ClosetZoneFormValues) {
    startSaveTransition(async () => {
      const result = await saveClosetZoneAction(values);

      if (!result.success) {
        notify.error("Closet zone could not be saved", result.message);
        return;
      }

      notify.success("Closet updated", result.message);
      setEditingZoneId(null);
      router.refresh();
    });
  }

  function handleDelete(zoneId: string) {
    startDeleteTransition(async () => {
      const result = await deleteClosetZoneAction({ zoneId });

      if (!result.success) {
        notify.error("Closet zone could not be deleted", result.message);
        return;
      }

      notify.success("Closet updated", result.message);
      setConfirmingDeleteZoneId(null);
      if (editingZoneId === zoneId) {
        setEditingZoneId(null);
      }
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader className="space-y-3">
          <Badge>Closet zones</Badge>
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Layers3 className="h-5 w-5 text-primary" />
              Organize storage zones
            </CardTitle>
            <CardDescription className="mt-2">
              Create zones, edit their purpose, and keep item placement easy to understand across the wardrobe.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {zoneSummaries.length ? (
            zoneSummaries.map((zone) => {
              const isEditing = editingZoneId === zone.id;
              const isConfirmingDelete = confirmingDeleteZoneId === zone.id;

              return (
                <div
                  key={zone.id}
                  className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4"
                >
                  {isEditing ? (
                    <div className="space-y-4">
                      <div>
                        <p className="font-semibold">{zone.name}</p>
                        <p className="text-sm text-muted-foreground">Update how this zone is labeled and described.</p>
                      </div>
                      <ZoneEditorForm
                        initialValues={{
                          id: zone.id,
                          name: zone.name,
                          type: zone.type as ClosetZoneFormValues["type"],
                          description: zone.description ?? "",
                        }}
                        submitLabel="Update zone"
                        submittingLabel="Updating"
                        isSaving={isSaving}
                        onCancel={() => setEditingZoneId(null)}
                        onSubmit={handleSave}
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-2">
                            <Badge>{zone.type.replaceAll("_", " ")}</Badge>
                            <Badge variant="outline">{zone.itemCount} items</Badge>
                            {zone.favoriteItemCount ? (
                              <Badge variant="outline">{zone.favoriteItemCount} favorites</Badge>
                            ) : null}
                          </div>
                          <div>
                            <p className="font-semibold">{zone.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {zone.description || "No description yet."}
                            </p>
                            {zone.dominantCategory ? (
                              <p className="mt-1 text-sm text-muted-foreground">
                                Dominant category: {zone.dominantCategory.replaceAll("_", " ")}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button asChild type="button" size="sm" variant="outline">
                            <Link href={`/dashboard/closet/zones/${zone.id}`}>View zone</Link>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingZoneId(zone.id)}
                          >
                            Edit
                          </Button>
                          {isConfirmingDelete ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={isDeleting}
                                onClick={() => handleDelete(zone.id)}
                              >
                                {isDeleting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                                Confirm delete
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmingDeleteZoneId(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmingDeleteZoneId(zone.id)}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <EmptyState
              title="No closet zones yet"
              description="Create your first zone to start organizing rails, drawers, shelves, or storage areas."
              icon={Layers3}
            />
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{editingZone ? "Edit zone" : "Create a new zone"}</CardTitle>
            <CardDescription>
              Use clear, real-world zone names so wardrobe placement stays consistent.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!editingZone ? (
              <ZoneEditorForm
                submitLabel="Create zone"
                submittingLabel="Creating"
                isSaving={isSaving}
                onSubmit={handleSave}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                You are editing <span className="font-medium text-foreground">{editingZone.name}</span> in the list on the left.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Organization guidance</CardTitle>
            <CardDescription>
              Simple, rules-based guidance to keep zones useful without overbuilding storage logic.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {suggestions.length ? (
              suggestions.map((suggestion) => (
                <div
                  key={suggestion.title}
                  className={`rounded-[1.25rem] border px-4 py-3 ${
                    suggestion.tone === "caution"
                      ? "border-amber-300/40 bg-amber-500/5"
                      : "border-border/70 bg-background/80"
                  }`}
                >
                  <p className="font-medium">{suggestion.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{suggestion.description}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Your current zones look balanced. Keep assigning items consistently so recommendations and packing stay accurate.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
