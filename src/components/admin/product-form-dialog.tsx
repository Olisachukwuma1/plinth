"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import {
  createProductAction,
  updateProductAction,
  type ProductFormState,
} from "@/app/actions/admin-products";
import { CATEGORIES } from "@/lib/categories";
import { PRODUCE_UNITS, type ProductDTO } from "@/types";
import { UPLOAD_MAX_FILES } from "@/lib/upload-constants";
import { AdminDialog } from "./admin-shell";
import { ImageUploader } from "./image-uploader";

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

  // The textarea is the single source of truth that the server action reads. Uploads add lines to it.
  const [imageText, setImageText] = useState(product?.images.join("\n") ?? "/images/placeholder.svg");
  const toLines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const imageLines = toLines(imageText);
  const addImage = (url: string) =>
    setImageText((t) => [...toLines(t).filter((l) => l !== "/images/placeholder.svg"), url].join("\n"));
  const removeImage = (url: string) =>
    setImageText((t) => toLines(t).filter((l) => l !== url).join("\n"));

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
        <Field name="price" label="Price per unit (USD)" errors={err("price")}>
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
      <fieldset className="gdx-field" aria-describedby="unit-hint">
        <legend>Sold by</legend>
        <div className="gdx-units" role="radiogroup" aria-label="Sold by">
          {PRODUCE_UNITS.map((u) => (
            <label key={u} className="gdx-unit">
              <input type="radio" name="unit" value={u} defaultChecked={(product?.unit ?? "kg") === u} required />
              <span>{u}</span>
            </label>
          ))}
        </div>
        <span className="gdx-hint" id="unit-hint">Price is per one unit and stock counts units.</span>
        {err("unit") && <span className="gdx-error">{err("unit")?.[0]}</span>}
      </fieldset>
      <div className="gdx-grid">
        <Field name="unitLabel" label="Unit label" errors={err("unitLabel")} hint="For example 50 kg bag or 1 bunch">
          <input id="unitLabel" name="unitLabel" type="text" defaultValue={product?.unitLabel} required {...bad("unitLabel")} />
        </Field>
        <Field name="minOrderQty" label="Minimum order (units)" errors={err("minOrderQty")}>
          <input id="minOrderQty" name="minOrderQty" type="number" min={1} step={1} defaultValue={product?.minOrderQty ?? 1} required {...bad("minOrderQty")} />
        </Field>
        <Field name="origin" label="Origin (farm or region)" errors={err("origin")}>
          <input id="origin" name="origin" type="text" defaultValue={product?.origin} required {...bad("origin")} />
        </Field>
        <Field name="harvestDate" label="Harvest date" errors={err("harvestDate")}>
          <input id="harvestDate" name="harvestDate" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={product?.harvestDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)} required {...bad("harvestDate")} />
        </Field>
      </div>
      <label className="gdx-check"><input type="checkbox" name="organic" defaultChecked={product?.organic} /> Organic</label>
      <label className="gdx-check"><input type="checkbox" name="inSeason" defaultChecked={product?.inSeason ?? true} /> In season</label>
      <ImageUploader urls={imageLines} max={UPLOAD_MAX_FILES} onAdd={addImage} onRemove={removeImage} />
      <Field name="images" label="Image URLs (fallback)" errors={err("images")} hint="One per line: a /public path, or an https URL. Uploads above add lines here.">
        <textarea id="images" name="images" value={imageText} onChange={(e) => setImageText(e.target.value)} {...bad("images")} />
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
