"use client";

import { useState, useTransition } from "react";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
} from "@/app/actions/products";
import type { Product } from "@prisma/client";
import { useRouter } from "next/navigation";

interface Props {
  products: Product[];
  defaultThreshold: number;
  organizationId: string;
}

const emptyForm = {
  name: "",
  sku: "",
  description: "",
  quantity: 0,
  costPrice: 0,
  sellingPrice: 0,
  lowStockThreshold: "" as string | number,
};

export default function ProductsClient({
  products,
  defaultThreshold,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Modal states
  const [showCreate, setShowCreate] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustAmount, setAdjustAmount] = useState(0);

  // Form state
  const [form, setForm] = useState({ ...emptyForm });
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  // Search
  const [search, setSearch] = useState("");

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setFormError("");
  };

  const openCreate = () => {
    setForm({ ...emptyForm });
    setFormError("");
    setShowCreate(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      name: p.name,
      sku: p.sku,
      description: p.description ?? "",
      quantity: p.quantity,
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      lowStockThreshold: p.lowStockThreshold ?? "",
    });
    setFormError("");
    setEditProduct(p);
  };

  const handleCreate = () => {
    startTransition(async () => {
      const data = {
        ...form,
        quantity: Number(form.quantity),
        costPrice: Number(form.costPrice),
        sellingPrice: Number(form.sellingPrice),
        lowStockThreshold: form.lowStockThreshold === "" ? null : Number(form.lowStockThreshold),
      };
      const res = await createProduct(data as any);
      if (res.error) {
        setFormError(res.error);
      } else {
        setShowCreate(false);
        router.refresh();
      }
    });
  };

  const handleUpdate = () => {
    if (!editProduct) return;
    startTransition(async () => {
      const data = {
        ...form,
        quantity: Number(form.quantity),
        costPrice: Number(form.costPrice),
        sellingPrice: Number(form.sellingPrice),
        lowStockThreshold: form.lowStockThreshold === "" ? null : Number(form.lowStockThreshold),
      };
      const res = await updateProduct(editProduct.id, data as any);
      if (res.error) {
        setFormError(res.error);
      } else {
        setEditProduct(null);
        router.refresh();
      }
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
      router.refresh();
    });
  };

  const handleAdjust = (dir: 1 | -1) => {
    if (!adjustTarget) return;
    startTransition(async () => {
      const res = await adjustStock(adjustTarget.id, adjustAmount * dir);
      if (res.error) {
        setActionError(res.error);
      } else {
        setAdjustTarget(null);
        setAdjustAmount(0);
        setActionError("");
        router.refresh();
      }
    });
  };

  const getStockBadge = (p: Product) => {
    const t = p.lowStockThreshold ?? defaultThreshold;
    if (p.quantity === 0)
      return <span className="badge badge-red">Out of Stock</span>;
    if (p.quantity <= t)
      return <span className="badge badge-yellow">Low Stock</span>;
    return <span className="badge badge-green">In Stock</span>;
  };

  return (
    <>
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4" style={{ marginBottom: 16 }}>
        <input
          className="form-input"
          style={{ maxWidth: 320 }}
          placeholder="🔍  Search by name or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="product-search"
        />
        <button id="add-product-btn" className="btn btn-primary" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Product
        </button>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">📦</div>
              <div className="empty-state-title">
                {search ? "No products match your search" : "No products yet"}
              </div>
              <p className="text-muted" style={{ marginTop: 6 }}>
                {!search && "Click "Add Product" to get started."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Cost</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    {p.description && (
                      <div className="text-sm" style={{ color: "var(--text-muted)", marginTop: 2 }}>
                        {p.description.slice(0, 50)}{p.description.length > 50 ? "…" : ""}
                      </div>
                    )}
                  </td>
                  <td><span className="font-mono">{p.sku}</span></td>
                  <td style={{ fontWeight: 700 }}>{p.quantity}</td>
                  <td className="text-muted">${p.costPrice.toFixed(2)}</td>
                  <td style={{ fontWeight: 600, color: "var(--success)" }}>${p.sellingPrice.toFixed(2)}</td>
                  <td>{getStockBadge(p)}</td>
                  <td>
                    <div className="flex gap-2">
                      <button
                        className="btn btn-ghost btn-sm"
                        title="Adjust Stock"
                        onClick={() => { setAdjustTarget(p); setAdjustAmount(0); setActionError(""); }}
                        id={`adjust-${p.id}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        title="Edit"
                        onClick={() => openEdit(p)}
                        id={`edit-${p.id}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        title="Delete"
                        style={{ color: "var(--danger)" }}
                        onClick={() => setDeleteTarget(p)}
                        id={`delete-${p.id}`}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add New Product</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="modal-body">
              {formError && <div className="alert alert-error">{formError}</div>}
              <ProductForm form={form} onChange={handleFormChange} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button id="create-product-submit" className="btn btn-primary" onClick={handleCreate} disabled={isPending}>
                {isPending ? <span className="spinner" /> : null}
                {isPending ? "Creating…" : "Create Product"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editProduct && (
        <div className="modal-overlay" onClick={() => setEditProduct(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Product</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditProduct(null)}>✕</button>
            </div>
            <div className="modal-body">
              {formError && <div className="alert alert-error">{formError}</div>}
              <ProductForm form={form} onChange={handleFormChange} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditProduct(null)}>Cancel</button>
              <button id="update-product-submit" className="btn btn-primary" onClick={handleUpdate} disabled={isPending}>
                {isPending ? <span className="spinner" /> : null}
                {isPending ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Delete Product</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p className="text-muted">
                Are you sure you want to delete <strong style={{ color: "var(--text-primary)" }}>{deleteTarget.name}</strong>? This action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button id="confirm-delete-btn" className="btn btn-danger" onClick={handleDelete} disabled={isPending}>
                {isPending ? <span className="spinner" style={{ borderTopColor: "var(--danger)" }} /> : null}
                {isPending ? "Deleting…" : "Delete Product"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div className="modal-overlay" onClick={() => setAdjustTarget(null)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Adjust Stock</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setAdjustTarget(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p className="text-muted" style={{ marginBottom: 4 }}>
                <strong style={{ color: "var(--text-primary)" }}>{adjustTarget.name}</strong>
              </p>
              <p className="text-muted">
                Current stock: <strong style={{ color: "var(--text-primary)" }}>{adjustTarget.quantity} units</strong>
              </p>
              {actionError && <div className="alert alert-error">{actionError}</div>}
              <div className="form-group">
                <label className="form-label">Adjustment Amount</label>
                <input
                  type="number"
                  className="form-input"
                  min={1}
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(Number(e.target.value))}
                  id="stock-adjust-amount"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAdjustTarget(null)}>Cancel</button>
              <button
                id="stock-decrease-btn"
                className="btn btn-danger"
                onClick={() => handleAdjust(-1)}
                disabled={isPending || adjustAmount <= 0}
              >
                − Remove
              </button>
              <button
                id="stock-increase-btn"
                className="btn btn-primary"
                onClick={() => handleAdjust(1)}
                disabled={isPending || adjustAmount <= 0}
              >
                + Add
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ProductForm({
  form,
  onChange,
}: {
  form: typeof emptyForm;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}) {
  return (
    <>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Product Name *</label>
          <input name="name" className="form-input" placeholder="Widget Pro" value={form.name} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label className="form-label">SKU *</label>
          <input name="sku" className="form-input" placeholder="WDG-001" value={form.sku} onChange={onChange} required />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Description</label>
        <textarea name="description" className="form-input" placeholder="Optional product description…" value={form.description} onChange={onChange} />
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Quantity</label>
          <input name="quantity" type="number" min={0} className="form-input" value={form.quantity} onChange={onChange} />
        </div>
        <div className="form-group">
          <label className="form-label">Low Stock Threshold</label>
          <input name="lowStockThreshold" type="number" min={0} className="form-input" placeholder="Leave blank for org default" value={form.lowStockThreshold as string} onChange={onChange} />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Cost Price ($)</label>
          <input name="costPrice" type="number" min={0} step="0.01" className="form-input" value={form.costPrice} onChange={onChange} />
        </div>
        <div className="form-group">
          <label className="form-label">Selling Price ($)</label>
          <input name="sellingPrice" type="number" min={0} step="0.01" className="form-input" value={form.sellingPrice} onChange={onChange} />
        </div>
      </div>
    </>
  );
}
