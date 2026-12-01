"use client";

import { Plus, Search } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { deleteProductAction } from "@/app/actions/admin-products";
import { formatPrice } from "@/lib/format";
import type { ProductDTO } from "@/types";
import { AdminDialog, AdminShell } from "./admin-shell";
import { ProductFormDialog } from "./product-form-dialog";

const LOW_STOCK = 5;

function DeleteDialog({ product, onClose }: { product: ProductDTO; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    start(async () => {
      const result = await deleteProductAction(product.id);
      if (result.ok) onClose();
      else setError(result.error ?? "Could not delete the product.");
    });
  }

  return <AdminDialog title="Delete listing" onClose={onClose}>
    <p>Delete <strong>{product.name}</strong>? Past orders keep their own copy of the name and price.</p>
    {error && <p className="gdx-error" role="alert">{error}</p>}
    <div className="gdx-actions">
      <button type="button" className="gd-secondary" onClick={onClose}>Cancel</button>
      <button type="button" className="gd-primary" onClick={confirm} disabled={pending}>{pending ? "Deleting..." : "Delete"}</button>
    </div>
  </AdminDialog>;
}

export function ProductAdmin({ products, readOnly = false }: { products: ProductDTO[]; readOnly?: boolean }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ProductDTO | "new" | null>(null);
  const [deleting, setDeleting] = useState<ProductDTO | null>(null);
  const closeEdit = useCallback(() => setEditing(null), []);

  const q = query.trim().toLowerCase();
  const shown = products.filter((p) => !q || `${p.name} ${p.category} ${p.slug}`.toLowerCase().includes(q));

  return <AdminShell title="Produce listings" description={`${products.length} listings in the catalogue.`} readOnly={readOnly}
    actions={readOnly ? null : <button type="button" className="gd-primary" onClick={() => setEditing("new")}><Plus aria-hidden="true" />New listing</button>}>
    <section className="gd-panel">
      <header className="gd-panel-head">
        <div><h2>Catalogue</h2><p>Post, edit and remove produce listings.</p></div>
        <label className="gd-search"><Search aria-hidden="true" />
          <input type="search" placeholder="Search listings" aria-label="Search listings" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </header>
      <div className="gd-table-scroll">
        <table>
          <thead><tr><th scope="col">Listing</th><th scope="col">Category</th><th scope="col">Price / unit</th><th scope="col">Stock</th><th scope="col"><span className="gd-sr">Actions</span></th></tr></thead>
          <tbody>
            {shown.map((p) => <tr key={p.id}>
              <td><span className="gdx-name">{p.name}</span><span className="gdx-sub">/{p.slug}{p.featured ? " · featured" : ""}{p.origin ? ` · ${p.origin}` : ""}</span></td>
              <td>{p.category}</td>
              <td>{formatPrice(p.priceCents)} / {p.unit}</td>
              <td><span className="gd-status" data-state={p.stock === 0 ? "coral" : p.stock <= LOW_STOCK ? undefined : "teal"}><i aria-hidden="true" />{p.stock === 0 ? "Out of stock" : p.stock}</span></td>
              <td>{!readOnly && <div className="gdx-row-actions">
                <button type="button" className="gd-secondary" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>Edit</button>
                <button type="button" className="gd-secondary" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}>Delete</button>
              </div>}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {shown.length === 0 && <p className="gd-empty" role="status">No matching listings.</p>}
    </section>
    {editing && <ProductFormDialog key={editing === "new" ? "new" : editing.id} product={editing === "new" ? undefined : editing} onClose={closeEdit} />}
    {deleting && <DeleteDialog product={deleting} onClose={() => setDeleting(null)} />}
  </AdminShell>;
}
