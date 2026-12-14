import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Field, Textarea } from "@/components/ui/Input";
import { Users, Truck, Sparkles, Plus, Trash2, Pencil, Check, X } from "lucide-react";
import { INR } from "@/lib/format";
import { useAuth } from "@/store/authStore";

const ICON_MAP = {
  users: Users,
  truck: Truck,
  sparkles: Sparkles,
};

const SERVING_STAFF_ID = "serving-staff";
const SERVING_STAFF_TITLE = "Serving Staff Per Person";
const TRANSPORT_ID = "transport";
const TRANSPORT_TITLE = "Transport";

const TRANSPORT_DISTANCE_SLABS = [
  { key: "0-10", label: "0 - 10 km" },
  { key: "10-15", label: "10 - 15 km" },
  { key: "15-20", label: "15 - 20 km" },
  { key: "20-25", label: "20 - 25 km" },
  { key: "25-30", label: "25 - 30 km" },
  { key: "30-35", label: "30 - 35 km" },
  { key: "35-40", label: "35 - 40 km" },
  { key: "40-45", label: "40 - 45 km" },
  { key: "45-50", label: "45 - 50 km" },
];

const createServingStaffCard = () => ({
  id: SERVING_STAFF_ID,
  iconKey: "users",
  name: SERVING_STAFF_TITLE,
  price: "",
  desc: "",
  fixedName: true,
});

const createTransportCard = () => ({
  id: TRANSPORT_ID,
  iconKey: "truck",
  type: "transport-slabs",
  name: TRANSPORT_TITLE,
  desc: "",
  fixedName: true,
  slabs: TRANSPORT_DISTANCE_SLABS.map((slab) => ({ ...slab, amount: "" })),
});

const createDefaultAddons = () => [createServingStaffCard(), createTransportCard()];

function isTransportCard(addon) {
  return addon.type === "transport-slabs" || addon.id === TRANSPORT_ID;
}

function hasAddonConfigured(addon) {
  if (isTransportCard(addon)) {
    return Array.isArray(addon.slabs) && addon.slabs.some((s) => s.amount !== "" && s.amount !== null && s.amount !== undefined);
  }
  return addon.price !== "" && addon.price !== null && addon.price !== undefined;
}

function createDraftFromAddon(addon) {
  if (isTransportCard(addon)) {
    const existingByKey = new Map((addon.slabs || []).map((s) => [s.key, s.amount]));
    return {
      name: TRANSPORT_TITLE,
      desc: addon.desc || "",
      slabs: TRANSPORT_DISTANCE_SLABS.map((slab) => {
        const val = existingByKey.get(slab.key);
        return {
          ...slab,
          amount: val !== "" && val !== null && val !== undefined ? String(val) : "",
        };
      }),
    };
  }
  return {
    name: addon.name || "",
    price: addon.price !== "" && addon.price != null ? String(addon.price) : "",
    desc: addon.desc || "",
  };
}

function buildInitialDrafts(list) {
  const drafts = {};
  for (const item of list) {
    if (!hasAddonConfigured(item)) {
      drafts[item.id] = createDraftFromAddon(item);
    }
  }
  return drafts;
}

function normalizeAddons(list, storageKey) {
  const normalized = list.map((item) => {
    if (item.id === SERVING_STAFF_ID) {
      return { ...item, name: SERVING_STAFF_TITLE, fixedName: true };
    }
    if (item.id === TRANSPORT_ID) {
      const existingByKey = new Map((item.slabs || []).map((s) => [s.key, s.amount]));
      return {
        ...item,
        iconKey: "truck",
        type: "transport-slabs",
        name: TRANSPORT_TITLE,
        fixedName: true,
        slabs: TRANSPORT_DISTANCE_SLABS.map((slab) => ({
          ...slab,
          amount: existingByKey.has(slab.key) ? existingByKey.get(slab.key) : "",
        })),
      };
    }
    return item;
  });

  const hasTransport = normalized.some((item) => item.id === TRANSPORT_ID);
  let transportRemoved = false;
  try {
    transportRemoved = localStorage.getItem(`${storageKey}:removed-transport`) === "1";
  } catch {
    transportRemoved = false;
  }

  if (!hasTransport && !transportRemoved) {
    normalized.push(createTransportCard());
  }

  return normalized;
}

function loadSavedAddons(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return createDefaultAddons();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeAddons(parsed, storageKey) : createDefaultAddons();
  } catch {
    return createDefaultAddons();
  }
}

export default function Addons() {
  const user = useAuth((s) => s.user);
  const catererKey = user?.caterer_id || user?.id || user?.email || "default";
  const storageKey = `cm-caterer-addons:${catererKey}`;

  const [addonsList, setAddonsList] = useState(() => loadSavedAddons(storageKey));
  const [draftsById, setDraftsById] = useState(() => buildInitialDrafts(loadSavedAddons(storageKey)));

  // New add-on form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [desc, setDesc] = useState("");

  useEffect(() => {
    const loaded = loadSavedAddons(storageKey);
    setAddonsList(loaded);
    setDraftsById(buildInitialDrafts(loaded));
  }, [storageKey]);

  const persistAddons = (nextList) => {
    setAddonsList(nextList);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextList));
    } catch {
      // Ignore storage quota errors
    }
  };

  const startEdit = (addon) => {
    setDraftsById((prev) => ({
      ...prev,
      [addon.id]: createDraftFromAddon(addon),
    }));
  };

  const cancelEdit = (id) => {
    setDraftsById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const updateDraftField = (id, field, value) => {
    setDraftsById((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
      },
    }));
  };

  const updateTransportSlab = (id, slabKey, value) => {
    setDraftsById((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        slabs: (prev[id]?.slabs || []).map((slab) =>
          slab.key === slabKey ? { ...slab, amount: value } : slab
        ),
      },
    }));
  };

  const handleSaveEdit = (e, addon) => {
    e.preventDefault();
    const draft = draftsById[addon.id];
    if (!draft) return;

    if (isTransportCard(addon)) {
      const slabs = draft.slabs || [];
      const hasInvalid = slabs.some((s) => {
        if (s.amount === "") return false;
        const num = Number(s.amount);
        return !Number.isFinite(num) || num < 0;
      });
      if (hasInvalid) {
        toast.error("Please enter valid non-negative amounts for distance slabs.");
        return;
      }

      const hasAtLeastOne = slabs.some((s) => s.amount !== "");
      if (!hasAtLeastOne) {
        toast.error("Please enter at least one distance rate (₹ / km).");
        return;
      }

      const savedSlabs = slabs.map((s) => ({
        ...s,
        amount: s.amount === "" ? "" : Number(s.amount),
      }));

      const updated = addonsList.map((item) =>
        item.id === addon.id
          ? {
              ...item,
              name: TRANSPORT_TITLE,
              desc: (draft.desc || "").trim(),
              slabs: savedSlabs,
            }
          : item
      );

      persistAddons(updated);
      cancelEdit(addon.id);
      toast.success(`"${TRANSPORT_TITLE}" rates saved!`);
      return;
    }

    const isFixedName = addon.fixedName || addon.id === SERVING_STAFF_ID;
    const finalName = isFixedName ? SERVING_STAFF_TITLE : (draft.name || "").trim();
    const numericPrice = Number(draft.price);

    if (!finalName) {
      toast.error("Please enter a card name.");
      return;
    }
    if (draft.price === "" || !Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Please enter a valid non-negative price.");
      return;
    }

    const updated = addonsList.map((item) =>
      item.id === addon.id
        ? {
            ...item,
            name: finalName,
            price: numericPrice,
            desc: (draft.desc || "").trim(),
          }
        : item
    );

    persistAddons(updated);
    cancelEdit(addon.id);
    toast.success(`"${finalName}" saved!`);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericPrice = Number(price);

    if (!trimmedName) {
      toast.error("Please enter a service name.");
      return;
    }
    if (price === "" || !Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Please enter a valid non-negative price.");
      return;
    }

    const newAddon = {
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      iconKey: "sparkles",
      name: trimmedName,
      price: numericPrice,
      desc: desc.trim() || "Custom add-on service",
    };

    persistAddons([...addonsList, newAddon]);
    toast.success(`Add-on "${trimmedName}" added!`);
    setName("");
    setPrice("");
    setDesc("");
    setShowAddForm(false);
  };

  const handleDelete = (id) => {
    if (id === TRANSPORT_ID) {
      try {
        localStorage.setItem(`${storageKey}:removed-transport`, "1");
      } catch {
        // Ignore storage errors
      }
    }
    persistAddons(addonsList.filter((a) => a.id !== id));
    cancelEdit(id);
    toast.success("Add-on removed");
  };

  const handleRestoreDefaults = () => {
    try {
      localStorage.removeItem(`${storageKey}:removed-transport`);
    } catch {
      // Ignore storage errors
    }
    const defaults = createDefaultAddons();
    persistAddons(defaults);
    setDraftsById(buildInitialDrafts(defaults));
  };

  return (
    <>
      <PageHeader
        title="Add-ons"
        description="Upsell live stations, decoration, staff and equipment."
        action={
          <Button onClick={() => setShowAddForm((v) => !v)}>
            <Plus className="h-4 w-4" /> {showAddForm ? "Close" : "New add-on"}
          </Button>
        }
      />

      {showAddForm && (
        <Card className="mb-6 p-5 border-[var(--primary)] bg-surface">
          <h3 className="text-base font-semibold mb-3">Add New Add-on Service</h3>
          <form onSubmit={handleAdd} className="space-y-3">
            <Field label="Service Name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Live Mocktail Bar"
                required
              />
            </Field>
            <Field label="Price (₹)">
              <Input
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 5000"
                required
              />
            </Field>
            <Field label="Description">
              <Textarea
                className="min-h-[80px]"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Live mixologist with signature drinks"
              />
            </Field>
            <Button type="submit">Save Add-on</Button>
          </form>
        </Card>
      )}

      {addonsList.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl gradient-gold text-accent-foreground">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold">No add-on cards yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Restore the Serving Staff Per Person &amp; Transport cards or add a new add-on service.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button onClick={handleRestoreDefaults}>
              <Plus className="h-4 w-4" /> Restore Serving Staff &amp; Transport
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {addonsList.map((a) => {
            const Icon = ICON_MAP[a.iconKey] || Users;
            const draft = draftsById[a.id];
            const isEditing = Boolean(draft);
            const isTransport = isTransportCard(a);
            const isFixedName = a.fixedName || a.id === SERVING_STAFF_ID || isTransport;
            const isConfigured = hasAddonConfigured(a);

            return (
              <Card key={a.id} className="p-5 relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl gradient-gold text-accent-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{a.name}</h3>
                      {!isEditing && (
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {a.desc ||
                            (isTransport
                              ? "Distance-based transport charges (0 - 50 km)."
                              : "No description added yet. Click edit to add details.")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition"
                        title="Edit add-on"
                        aria-label={`Edit ${a.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(a.id)}
                      className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-[var(--danger)] transition"
                      title="Remove add-on"
                      aria-label={`Remove ${a.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  isTransport ? (
                    <form onSubmit={(e) => handleSaveEdit(e, a)} className="mt-4 space-y-4">
                      <div className="space-y-2.5">
                        <div className="text-sm font-medium text-foreground">
                          Distance Pricing Slabs (₹ / km)
                        </div>
                        {(draft.slabs || []).map((slab) => (
                          <div
                            key={slab.key}
                            className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 rounded-lg border border-border bg-background/60 px-3 py-2"
                          >
                            <span className="w-28 shrink-0 text-sm font-medium text-foreground">
                              {slab.label}
                            </span>
                            <span className="hidden sm:inline text-sm text-muted-foreground">=</span>
                            <div className="flex items-center gap-2 flex-1 max-w-xs">
                              <span className="text-sm font-semibold text-foreground">₹</span>
                              <Input
                                type="number"
                                min="0"
                                step="1"
                                value={slab.amount}
                                onChange={(e) => updateTransportSlab(a.id, slab.key, e.target.value)}
                                placeholder="Amount"
                                className="h-9"
                              />
                              <span className="text-xs font-medium text-muted-foreground shrink-0">
                                / km
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Field label="Description (Optional)">
                        <Textarea
                          className="min-h-[76px]"
                          value={draft.desc}
                          onChange={(e) => updateDraftField(a.id, "desc", e.target.value)}
                          placeholder="e.g. Delivery & pickup charges based on venue distance"
                        />
                      </Field>

                      <div className="flex items-center gap-2 pt-1">
                        <Button type="submit" size="sm">
                          <Check className="h-4 w-4" /> Save
                        </Button>
                        {isConfigured && (
                          <Button type="button" size="sm" variant="outline" onClick={() => cancelEdit(a.id)}>
                            <X className="h-4 w-4" /> Cancel
                          </Button>
                        )}
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={(e) => handleSaveEdit(e, a)} className="mt-4 space-y-3">
                      {!isFixedName && (
                        <Field label="Service Name">
                          <Input
                            value={draft.name}
                            onChange={(e) => updateDraftField(a.id, "name", e.target.value)}
                            placeholder="Service name"
                            required
                          />
                        </Field>
                      )}
                      <Field label={isFixedName ? "Price per Person (₹)" : "Price (₹)"}>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={draft.price}
                          onChange={(e) => updateDraftField(a.id, "price", e.target.value)}
                          placeholder="e.g. 250"
                          required
                        />
                      </Field>
                      <Field label="Description">
                        <Textarea
                          className="min-h-[84px]"
                          value={draft.desc}
                          onChange={(e) => updateDraftField(a.id, "desc", e.target.value)}
                          placeholder="e.g. Uniformed serving staff for buffet, table service, and guest assistance"
                        />
                      </Field>
                      <div className="flex items-center gap-2 pt-1">
                        <Button type="submit" size="sm">
                          <Check className="h-4 w-4" /> Save
                        </Button>
                        {isConfigured && (
                          <Button type="button" size="sm" variant="outline" onClick={() => cancelEdit(a.id)}>
                            <X className="h-4 w-4" /> Cancel
                          </Button>
                        )}
                      </div>
                    </form>
                  )
                ) : isTransport ? (
                  <div className="mt-4 pl-0 sm:pl-14 space-y-2">
                    {isConfigured ? (
                      (a.slabs || []).map((slab) => {
                        const hasAmount =
                          slab.amount !== "" && slab.amount !== null && slab.amount !== undefined;
                        return (
                          <div
                            key={slab.key}
                            className="flex items-center justify-between rounded-lg border border-border/70 bg-background/50 px-3.5 py-2 text-sm max-w-md"
                          >
                            <span className="font-medium text-foreground">{slab.label}</span>
                            <span className={hasAmount ? "font-semibold text-foreground" : "text-muted-foreground text-xs"}>
                              {hasAmount ? `${INR(slab.amount)} / km` : "Not set"}
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        className="text-sm font-medium text-[var(--primary)] hover:underline"
                      >
                        Set distance rates (0 - 50 km)
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 flex items-baseline gap-1.5 pl-14">
                    {isConfigured ? (
                      <>
                        <span className="font-display text-xl">{INR(a.price)}</span>
                        {isFixedName && (
                          <span className="text-xs text-muted-foreground">/ person</span>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        className="text-sm font-medium text-[var(--primary)] hover:underline"
                      >
                        Set price &amp; description
                      </button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
