"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import {
  createProductAction,
  updateProductAction,
  type ProductFormState,
} from "@/app/actions/admin-products";
import { CATEGORIES } from "@/lib/categories";
import type { ProductDTO } from "@/types";
import { AdminDialog } from "./admin-shell";

const initial: ProductFormState = {};

function Field({ name, label, errors, hint, children }: {
  name: string;
  label: string;
  errors?: string[];
  hint?: string;
  children: ReactNode;
}) {
  return <div className="gdx-field">
    <label htmlFor={name}>{label}</label>
    {children}
    {hint && !errors?.length && <span className="gdx-hint">{hint}</span>}
    {errors?.[0] && <span className="gdx-error" id={`${name}-error`}>{errors[0]}</span>}
  </div>;
}

export function ProductFormDialog({ product, onClose }: { product?: ProductDTO; onClose: () => void }) {
  const [state, action, pending] = useActionState(product ? updateProductAction : createProductAction, initial);
  const err = (name: string) => state.fieldErrors?.[name];
  const bad = (name: string) => ({ "aria-invalid": !!err(name), "aria-describedby": err(name) ? `${name}-error` : undefined });

  useEffect(() => { if (state.ok) onClose(); }, [state.ok, onClose]);

  return <AdminDialog title={product ? "Edit listing" : "New listing"} wide onClose={onClose}>
    <form action={action} className="gdx-form" noValidate>
      {product && <input type="hidden" name="id" value={product.id} />}
      {state.error && <p className="gdx-error" role="alert">{state.error}</p>}
      <Field name="name" label="Name" errors={err("name")}>
        <input id="name" name="name" type="text" defaultValue={product?.name} required {...bad("name")} />
      </Field>
      <Field name="slug" label="Slug" errors={err("slug")} hint="Leave blank to generate it from the name.">
        <input id="slug" name="slug" type="text" defaultValue={product?.slug} {...bad("slug")} />
      </Field>
      <Field name="description" label="Description" errors={err("description")}>
        <textarea id="description" name="description" defaultValue={product?.description} required {...bad("description")} />
      </Field>
      <div className="gdx-grid">
        <Field name="price" label="Price (USD)" errors={err("price")}>
          <input id="price" name="price" type="text" inputMode="decimal" defaultValue={product ? (product.priceCents / 100).toFixed(2) : ""} required {...bad("price")} />
        </Field>
        <Field name="category" label="Category" errors={err("category")}>
          <select id="category" name="category" defaultValue={product?.category ?? ""} required {...bad("category")}>
            <option value="" disabled>Choose a category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field name="stock" label="Stock" errors={err("stock")}>
          <input id="stock" name="stock" type="number" min={0} step={1} defaultValue={product?.stock ?? 0} required {...bad("stock")} />
        </Field>
        <Field name="rating" label="Rating (0 to 5)" errors={err("rating")}>
          <input id="rating" name="rating" type="number" min={0} max={5} step={0.1} defaultValue={product?.rating ?? 0} {...bad("rating")} />
        </Field>
      </div>
      <Field name="images" label="Images" errors={err("images")} hint="One /public path per line, for example /images/placeholder.svg">
        <textarea id="images" name="images" defaultValue={product?.images.join("\n") ?? "/images/placeholder.svg"} {...bad("images")} />
      </Field>
      <Field name="specs" label="Specs" errors={err("specs")} hint='One per line as "Label: Value"'>
        <textarea id="specs" name="specs" defaultValue={product?.specs.map((s) => `${s.label}: ${s.value}`).join("\n")} {...bad("specs")} />
      </Field>
      <label className="gdx-check"><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Featured listing</label>
      <div className="gdx-actions">
        <button type="button" className="gd-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="gd-primary" disabled={pending}>{pending ? "Saving..." : product ? "Save changes" : "Post listing"}</button>
      </div>
    </form>
  </AdminDialog>;
}
