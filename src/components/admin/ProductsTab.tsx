"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus, Save, Check, Package, Layers } from "lucide-react";
import type { AdminProductSummary, ProductKind, SeasonSlug } from "@/lib/contracts";
import type { AdminVariantRecord } from "@/lib/db/admin";

interface ProductsTabProps {
  products: AdminProductSummary[];
  variants: AdminVariantRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (kind: "success" | "error", message: string) => void;
}

const SEASONS: Array<{ value: SeasonSlug; label: string }> = [
  { value: "spring", label: "Spring" },
  { value: "summer", label: "Summer" },
  { value: "fall", label: "Fall" },
  { value: "winter", label: "Winter" },
];

function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function ProductsTab({
  products,
  variants,
  onRefresh,
  onNotify,
}: ProductsTabProps) {
  const [kindFilter, setKindFilter] = useState<"all" | ProductKind>("all");
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productDraft, setProductDraft] = useState<Partial<AdminProductSummary>>({});
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const [variantEdits, setVariantEdits] = useState<
    Record<string, { priceDollars: string; stockQuantity: string; isActive: boolean }>
  >({});
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null);

  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    kind: "cover" as ProductKind,
    slug: "",
    name: "",
    subtitle: "",
    description: "",
    season: "spring" as SeasonSlug,
    material: "",
    closureType: "Concealed YKK Brass Zipper",
    careInstructions: "Machine wash cold gentle; line dry.",
    roomImageUrl: "/images/covers/basketweave-khaki.png",
    fabricImageUrl: "/images/fabrics/basketweave-khaki.png",
    isActive: true,
    isFeatured: false,
  });

  const [addingVariantForProductId, setAddingVariantForProductId] = useState<string | null>(
    null
  );
  const [newVariant, setNewVariant] = useState({
    sku: "",
    name: "",
    sizeLabel: '18" × 18"',
    colorName: "Khaki",
    colorHex: "#C9B896",
    material: "",
    priceDollars: "42.00",
    stockQuantity: "3",
    imageUrl: "",
    fabricCloseUpUrl: "",
  });

  const filteredProducts = products.filter(
    (p) => kindFilter === "all" || p.kind === kindFilter
  );

  const variantsByProduct = new Map<string, AdminVariantRecord[]>();
  for (const v of variants) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push(v);
    variantsByProduct.set(v.productId, list);
  }

  function startEditProduct(p: AdminProductSummary) {
    setEditingProductId(p.id);
    setProductDraft({
      name: p.name,
      subtitle: p.subtitle,
      description: p.description,
      season: p.season ?? "spring",
      material: p.material,
      closureType: p.closureType ?? "",
      careInstructions: p.careInstructions,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
    });
  }

  async function uploadImage(scope: "product" | "variant", id: string, file: File) {
    if (file.size > 5_000_000) {
      onNotify("error", "Image must be 5 MB or smaller.");
      return;
    }
    const key = `${scope}:${id}`;
    setUploadingKey(key);
    try {
      const body = new FormData();
      body.set("scope", scope);
      body.set("id", id);
      body.set("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to upload image.");
      await onRefresh();
      onNotify(
        "success",
        scope === "product"
          ? "Shop photo updated for this product and its variants."
          : "Variant photo updated."
      );
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to upload image.");
    } finally {
      setUploadingKey(null);
    }
  }

  async function saveProduct(productId: string, kind: ProductKind) {
    setSavingProduct(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: productDraft.name,
          subtitle: productDraft.subtitle,
          description: productDraft.description,
          season: kind === "cover" ? productDraft.season : null,
          material: productDraft.material,
          closureType: productDraft.closureType || null,
          careInstructions: productDraft.careInstructions,
          isActive: productDraft.isActive,
          isFeatured: productDraft.isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update product.");
      setEditingProductId(null);
      await onRefresh();
      onNotify("success", `Updated ${data.product.name}.`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newProduct,
          season: newProduct.kind === "cover" ? newProduct.season : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create product.");
      setShowNewProduct(false);
      setNewProduct((prev) => ({ ...prev, slug: "", name: "", subtitle: "", description: "" }));
      await onRefresh();
      onNotify("success", `Created product "${data.product.name}".`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to create product.");
    }
  }

  function getVariantEditState(v: AdminVariantRecord) {
    return (
      variantEdits[v.id] ?? {
        priceDollars: (v.priceCents / 100).toFixed(2),
        stockQuantity: String(v.stockQuantity),
        isActive: v.isActive,
      }
    );
  }

  function updateVariantEditField(
    v: AdminVariantRecord,
    patch: Partial<{ priceDollars: string; stockQuantity: string; isActive: boolean }>
  ) {
    const current = getVariantEditState(v);
    setVariantEdits((prev) => ({
      ...prev,
      [v.id]: { ...current, ...patch },
    }));
  }

  async function saveVariant(v: AdminVariantRecord) {
    const edit = getVariantEditState(v);
    const priceCents = Math.round(Number(edit.priceDollars) * 100);
    const stockQuantity = Number.parseInt(edit.stockQuantity, 10);

    if (!Number.isFinite(priceCents) || priceCents < 0) {
      onNotify("error", "Price must be a valid non-negative dollar amount.");
      return;
    }
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      onNotify("error", "Stock quantity must be a whole number (0 or higher).");
      return;
    }

    setSavingVariantId(v.id);
    try {
      const res = await fetch(`/api/admin/variants/${v.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceCents,
          stockQuantity,
          isActive: edit.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update variant.");
      setVariantEdits((prev) => {
        const next = { ...prev };
        delete next[v.id];
        return next;
      });
      await onRefresh();
      onNotify("success", `Saved ${v.sku} (${formatMoney(priceCents)}, stock ${stockQuantity}).`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save variant.");
    } finally {
      setSavingVariantId(null);
    }
  }

  async function handleCreateVariant(e: React.FormEvent, product: AdminProductSummary) {
    e.preventDefault();
    const priceCents = Math.round(Number(newVariant.priceDollars) * 100);
    const stockQuantity = Number.parseInt(newVariant.stockQuantity, 10);
    if (!Number.isFinite(priceCents) || priceCents < 0) {
      onNotify("error", "Enter a valid non-negative price.");
      return;
    }
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      onNotify("error", "Enter a valid non-negative stock quantity.");
      return;
    }

    try {
      const res = await fetch("/api/admin/variants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          sku: newVariant.sku,
          name: newVariant.name,
          sizeLabel: newVariant.sizeLabel,
          colorName: newVariant.colorName,
          colorHex: newVariant.colorHex,
          material: newVariant.material || product.material,
          priceCents,
          stockQuantity,
          isActive: true,
          imageUrl: newVariant.imageUrl || product.roomImageUrl,
          fabricCloseUpUrl: newVariant.fabricCloseUpUrl || product.fabricImageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create variant.");
      setAddingVariantForProductId(null);
      setNewVariant((prev) => ({ ...prev, sku: "", name: "" }));
      await onRefresh();
      onNotify("success", `Added variant ${data.variant.sku}. Remember to set Fit Rules if this is a cover.`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to add variant.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(["all", "insert", "cover"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                kindFilter === k
                  ? "bg-charcoal text-ivory"
                  : "border border-sand bg-white text-stone hover:border-charcoal/40 hover:text-charcoal"
              }`}
            >
              {k === "all"
                ? `All (${products.length})`
                : k === "insert"
                  ? `Inserts (${products.filter((p) => p.kind === "insert").length})`
                  : `Covers (${products.filter((p) => p.kind === "cover").length})`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowNewProduct((s) => !s)}
          className="inline-flex items-center gap-2 rounded-full bg-olive px-4 py-2 text-sm font-medium text-ivory transition hover:bg-olive-dark"
        >
          <Plus className="h-4 w-4" />
          New Product
        </button>
      </div>

      {showNewProduct && (
        <form
          onSubmit={handleCreateProduct}
          className="rounded-2xl border border-sand bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-charcoal">
              Create New Catalog Product
            </h3>
            <button
              type="button"
              onClick={() => setShowNewProduct(false)}
              className="text-sm text-stone hover:text-charcoal"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="text-stone font-medium">Product Kind</span>
              <select
                value={newProduct.kind}
                onChange={(e) =>
                  setNewProduct((p) => ({ ...p, kind: e.target.value as ProductKind }))
                }
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
              >
                <option value="cover">Pillow Cover</option>
                <option value="insert">Pillow Insert</option>
              </select>
            </label>

            <label className="block text-sm">
              <span className="text-stone font-medium">Name</span>
              <input
                required
                value={newProduct.name}
                onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Terracotta Linen Cover"
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
              />
            </label>

            <label className="block text-sm">
              <span className="text-stone font-medium">Slug (lowercase-hyphens)</span>
              <input
                required
                value={newProduct.slug}
                onChange={(e) =>
                  setNewProduct((p) => ({ ...p, slug: e.target.value.toLowerCase() }))
                }
                placeholder="e.g. terracotta-linen-cover"
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal font-mono text-xs"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="text-stone font-medium">Subtitle</span>
              <input
                value={newProduct.subtitle}
                onChange={(e) => setNewProduct((p) => ({ ...p, subtitle: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
              />
            </label>

            <label className="block text-sm">
              <span className="text-stone font-medium">Material</span>
              <input
                value={newProduct.material}
                onChange={(e) => setNewProduct((p) => ({ ...p, material: e.target.value }))}
                placeholder="e.g. Belgian Washed Linen"
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
              />
            </label>

            {newProduct.kind === "cover" && (
              <label className="block text-sm">
                <span className="text-stone font-medium">Season</span>
                <select
                  value={newProduct.season}
                  onChange={(e) =>
                    setNewProduct((p) => ({ ...p, season: e.target.value as SeasonSlug }))
                  }
                  className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
                >
                  {SEASONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="block text-sm">
            <span className="text-stone font-medium">Description</span>
            <textarea
              rows={2}
              value={newProduct.description}
              onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-full bg-charcoal px-5 py-2 text-sm font-medium text-ivory hover:bg-charcoal/90"
            >
              Create Product
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {filteredProducts.map((product) => {
          const productVariants = variantsByProduct.get(product.id) ?? [];
          const isEditing = editingProductId === product.id;

          return (
            <div
              key={product.id}
              className="rounded-2xl border border-sand bg-white overflow-hidden shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/70 bg-linen/50 px-6 py-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        product.kind === "insert"
                          ? "bg-charcoal text-ivory"
                          : "bg-olive-muted text-olive-dark"
                      }`}
                    >
                      {product.kind === "insert" ? (
                        <Package className="h-3 w-3" />
                      ) : (
                        <Layers className="h-3 w-3" />
                      )}
                      {product.kind === "insert" ? "Insert" : "Cover"}
                    </span>
                    {product.season && (
                      <span className="rounded-full border border-sand bg-ivory px-2.5 py-0.5 text-xs capitalize text-stone">
                        {product.season}
                      </span>
                    )}
                    {!product.isActive && (
                      <span className="rounded-full bg-terracotta-muted px-2.5 py-0.5 text-xs font-medium text-terracotta-dark">
                        Hidden
                      </span>
                    )}
                    <span className="font-mono text-xs text-stone">/{product.slug}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-charcoal">
                    {product.name}
                  </h3>
                  <p className="text-sm text-stone">
                    {product.subtitle} · {product.material}
                    {product.closureType ? ` · ${product.closureType}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      isEditing ? setEditingProductId(null) : startEditProduct(product)
                    }
                    className="rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal hover:border-charcoal/40"
                  >
                    {isEditing ? "Close Editor" : "Edit Product"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAddingVariantForProductId(
                        addingVariantForProductId === product.id ? null : product.id
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-olive/40 bg-olive-muted/60 px-3.5 py-1.5 text-xs font-medium text-olive-dark hover:bg-olive-muted"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Variant
                  </button>
                </div>
              </div>

              {isEditing && (
                <div className="border-b border-sand bg-ivory/70 px-6 py-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-4 rounded-xl border border-sand bg-white px-4 py-3">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-sand bg-linen">
                      {product.roomImageUrl ? (
                        <Image
                          src={product.roomImageUrl}
                          alt=""
                          width={80}
                          height={80}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center px-2 text-center text-[10px] text-stone">
                          No photo
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-charcoal">Shop photo</p>
                      <p className="mt-0.5 text-xs text-stone">
                        JPEG, PNG, or WebP, up to 5 MB. This replaces the photo on the shop for
                        this product and every variant.
                      </p>
                      <label className="mt-2 inline-flex cursor-pointer items-center rounded-full border border-sand bg-ivory px-3 py-1.5 text-xs font-medium text-charcoal hover:border-charcoal/40">
                        {uploadingKey === `product:${product.id}` ? "Uploading..." : "Upload photo"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={uploadingKey !== null}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) void uploadImage("product", product.id, file);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="block text-xs">
                      <span className="font-medium text-stone">Product Name</span>
                      <input
                        value={productDraft.name ?? ""}
                        onChange={(e) =>
                          setProductDraft((d) => ({ ...d, name: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-sand bg-white px-3 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-medium text-stone">Subtitle</span>
                      <input
                        value={productDraft.subtitle ?? ""}
                        onChange={(e) =>
                          setProductDraft((d) => ({ ...d, subtitle: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-sand bg-white px-3 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-medium text-stone">Material</span>
                      <input
                        value={productDraft.material ?? ""}
                        onChange={(e) =>
                          setProductDraft((d) => ({ ...d, material: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-sand bg-white px-3 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {product.kind === "cover" && (
                      <label className="block text-xs">
                        <span className="font-medium text-stone">Season</span>
                        <select
                          value={(productDraft.season as SeasonSlug) ?? "spring"}
                          onChange={(e) =>
                            setProductDraft((d) => ({
                              ...d,
                              season: e.target.value as SeasonSlug,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-sand bg-white px-3 py-1.5 text-sm text-charcoal"
                        >
                          {SEASONS.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="block text-xs">
                      <span className="font-medium text-stone">Closure Type</span>
                      <input
                        value={productDraft.closureType ?? ""}
                        onChange={(e) =>
                          setProductDraft((d) => ({ ...d, closureType: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-sand bg-white px-3 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                    <label className="block text-xs">
                      <span className="font-medium text-stone">Care Instructions</span>
                      <input
                        value={productDraft.careInstructions ?? ""}
                        onChange={(e) =>
                          setProductDraft((d) => ({
                            ...d,
                            careInstructions: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-sand bg-white px-3 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <div className="flex items-center gap-5 text-sm">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(productDraft.isActive)}
                          onChange={(e) =>
                            setProductDraft((d) => ({ ...d, isActive: e.target.checked }))
                          }
                          className="rounded border-sand accent-olive"
                        />
                        <span>Active in Storefront</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(productDraft.isFeatured)}
                          onChange={(e) =>
                            setProductDraft((d) => ({ ...d, isFeatured: e.target.checked }))
                          }
                          className="rounded border-sand accent-olive"
                        />
                        <span>Featured</span>
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={savingProduct}
                      onClick={() => saveProduct(product.id, product.kind)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-olive px-4 py-1.5 text-xs font-medium text-ivory hover:bg-olive-dark disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingProduct ? "Saving..." : "Save Product"}
                    </button>
                  </div>
                </div>
              )}

              {addingVariantForProductId === product.id && (
                <form
                  onSubmit={(e) => handleCreateVariant(e, product)}
                  className="border-b border-sand bg-olive-muted/25 px-6 py-4 space-y-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-olive-dark">
                    Add New Variant to {product.name}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <input
                      required
                      placeholder="SKU (e.g. COV-NEW-20)"
                      value={newVariant.sku}
                      onChange={(e) => setNewVariant((v) => ({ ...v, sku: e.target.value }))}
                      className="rounded-lg border border-sand bg-white px-3 py-1.5 text-sm font-mono"
                    />
                    <input
                      required
                      placeholder="Variant Name"
                      value={newVariant.name}
                      onChange={(e) => setNewVariant((v) => ({ ...v, name: e.target.value }))}
                      className="rounded-lg border border-sand bg-white px-3 py-1.5 text-sm"
                    />
                    <input
                      placeholder='Size Label (e.g. 20" × 20")'
                      value={newVariant.sizeLabel}
                      onChange={(e) =>
                        setNewVariant((v) => ({ ...v, sizeLabel: e.target.value }))
                      }
                      className="rounded-lg border border-sand bg-white px-3 py-1.5 text-sm"
                    />
                    <input
                      placeholder="Color Name"
                      value={newVariant.colorName}
                      onChange={(e) =>
                        setNewVariant((v) => ({ ...v, colorName: e.target.value }))
                      }
                      className="rounded-lg border border-sand bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-stone">
                      Price ($)
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={newVariant.priceDollars}
                        onChange={(e) =>
                          setNewVariant((v) => ({ ...v, priceDollars: e.target.value }))
                        }
                        className="w-24 rounded-lg border border-sand bg-white px-2.5 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-stone">
                      Stock
                      <input
                        type="number"
                        min="0"
                        value={newVariant.stockQuantity}
                        onChange={(e) =>
                          setNewVariant((v) => ({ ...v, stockQuantity: e.target.value }))
                        }
                        className="w-20 rounded-lg border border-sand bg-white px-2.5 py-1.5 text-sm text-charcoal"
                      />
                    </label>
                    <button
                      type="submit"
                      className="ml-auto rounded-full bg-olive px-4 py-1.5 text-xs font-medium text-ivory hover:bg-olive-dark"
                    >
                      Save Variant
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-sand/60 bg-ivory/40 text-xs uppercase tracking-wider text-stone">
                    <tr>
                      <th className="px-6 py-2.5">SKU / Variant</th>
                      <th className="px-4 py-2.5">Photo</th>
                      <th className="px-4 py-2.5">Size &amp; Color</th>
                      <th className="px-4 py-2.5">Price (USD)</th>
                      <th className="px-4 py-2.5">Stock</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-6 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/50">
                    {productVariants.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-4 text-center text-xs text-stone">
                          No variants yet. Click &ldquo;Add Variant&rdquo; above.
                        </td>
                      </tr>
                    ) : (
                      productVariants.map((v) => {
                        const edit = getVariantEditState(v);
                        const isDirty = Boolean(variantEdits[v.id]);
                        const stockNum = Number.parseInt(edit.stockQuantity, 10);

                        return (
                          <tr key={v.id} className="hover:bg-ivory/40">
                            <td className="px-6 py-3">
                              <div className="font-medium text-charcoal">{v.name}</div>
                              <div className="font-mono text-xs text-stone">{v.sku}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-sand bg-linen">
                                  {v.imageUrl ? (
                                    <Image
                                      src={v.imageUrl}
                                      alt=""
                                      width={40}
                                      height={40}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : null}
                                </div>
                                <label className="cursor-pointer text-xs font-medium text-olive-dark hover:underline">
                                  {uploadingKey === `variant:${v.id}` ? "Uploading..." : "Replace"}
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    aria-label={`Photo for ${v.sku}`}
                                    className="sr-only"
                                    disabled={uploadingKey !== null}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (file) void uploadImage("variant", v.id, file);
                                    }}
                                  />
                                </label>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-stone">
                              <div className="flex items-center gap-2">
                                {v.colorHex && (
                                  <span
                                    className="inline-block h-3.5 w-3.5 rounded-full border border-charcoal/20"
                                    style={{ backgroundColor: v.colorHex }}
                                  />
                                )}
                                <span>
                                  {[v.sizeLabel, v.colorName].filter(Boolean).join(" · ") || "—"}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1">
                                <span className="text-stone">$</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  aria-label={`Price for ${v.sku}`}
                                  value={edit.priceDollars}
                                  onChange={(e) =>
                                    updateVariantEditField(v, { priceDollars: e.target.value })
                                  }
                                  className="w-20 rounded-md border border-sand bg-ivory px-2 py-1 text-sm text-charcoal"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`Stock for ${v.sku}`}
                                  value={edit.stockQuantity}
                                  onChange={(e) =>
                                    updateVariantEditField(v, { stockQuantity: e.target.value })
                                  }
                                  className="w-20 rounded-md border border-sand bg-ivory px-2 py-1 text-sm text-charcoal"
                                />
                                {stockNum === 0 && (
                                  <span className="rounded-full bg-terracotta-muted px-2 py-0.5 text-[11px] font-medium text-terracotta-dark">
                                    Sold Out
                                  </span>
                                )}
                                {stockNum > 0 && stockNum <= 5 && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                    Low
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={edit.isActive}
                                  onChange={(e) =>
                                    updateVariantEditField(v, { isActive: e.target.checked })
                                  }
                                  className="accent-olive"
                                />
                                <span>{edit.isActive ? "Active" : "Inactive"}</span>
                              </label>
                            </td>
                            <td className="px-6 py-3 text-right">
                              <button
                                type="button"
                                disabled={!isDirty || savingVariantId === v.id}
                                onClick={() => saveVariant(v)}
                                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                                  isDirty
                                    ? "bg-olive text-ivory hover:bg-olive-dark"
                                    : "border border-sand text-stone/60 cursor-not-allowed"
                                }`}
                              >
                                <Check className="h-3.5 w-3.5" />
                                {savingVariantId === v.id ? "Saving..." : "Save"}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
