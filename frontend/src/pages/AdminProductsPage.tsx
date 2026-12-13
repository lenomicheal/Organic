import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../api/products";
import { useAdminAuth } from "../context/adminAuth";
import { useToast } from "../context/toast";
import type { Product, ProductInput } from "../types/product";
import { formatMoney } from "../utils/format";

const EMPTY_PRODUCT: ProductInput = {
  name: "",
  description: "",
  price: 0,
  stockQuantity: 0,
  imageUrl: "",
};

export function AdminProductsPage() {
  const { authorization } = useAdminAuth();
  const { notify } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    let active = true;
    getProducts()
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load products");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authorization) return;
    setSaving(true);
    setError("");
    setNotice("");

    const formData = new FormData(event.currentTarget);
    const product: ProductInput = {
      name: String(formData.get("name") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim() || null,
      price: Number(formData.get("price")),
      stockQuantity: Number(formData.get("stockQuantity")),
      imageUrl: String(formData.get("imageUrl") ?? "").trim() || null,
    };

    try {
      const saved = editing
        ? await updateProduct(editing.id, product, authorization)
        : await createProduct(product, authorization);
      setProducts((current) =>
        editing
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved].sort((a, b) => a.id - b.id)
      );
      setEditing(null);
      setFormKey((key) => key + 1);
      setNotice(editing ? "Product updated." : "Product created.");
      notify(editing ? "Product updated." : "Product created.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save product");
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product: Product) {
    if (!authorization || !window.confirm(`Delete "${product.name}"?`)) return;
    setError("");
    setNotice("");
    try {
      await deleteProduct(product.id, authorization);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      if (editing?.id === product.id) {
        setEditing(null);
        setFormKey((key) => key + 1);
      }
      setNotice("Product deleted.");
      notify("Product deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete product");
    }
  }

  function startEditing(product: Product) {
    setEditing(product);
    setFormKey((key) => key + 1);
  }

  function cancelEditing() {
    setEditing(null);
    setFormKey((key) => key + 1);
  }

  const initialValues = editing ?? EMPTY_PRODUCT;

  return (
    <section className="page-container page-section admin-page">
      <Link className="text-link" to="/admin/orders">Back to orders</Link>
      <div className="section-heading admin-heading">
        <div>
          <span className="eyebrow">Admin tools</span>
          <h1>Products</h1>
        </div>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      <div className="product-admin-layout">
        <form className="panel product-form" key={formKey} onSubmit={submitProduct}>
          <h2>{editing ? "Edit product" : "Add a product"}</h2>
          <label className="field">
            <span>Name</span>
            <input name="name" required maxLength={120} defaultValue={initialValues.name} />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea name="description" rows={3} defaultValue={initialValues.description ?? ""} />
          </label>
          <div className="field-row">
            <label className="field">
              <span>Price</span>
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                required
                defaultValue={initialValues.price}
              />
            </label>
            <label className="field">
              <span>Stock</span>
              <input
                name="stockQuantity"
                type="number"
                min="0"
                step="1"
                required
                defaultValue={initialValues.stockQuantity}
              />
            </label>
          </div>
          <label className="field">
            <span>Image URL <small>(optional)</small></span>
            <input
              name="imageUrl"
              type="url"
              placeholder="https://..."
              defaultValue={initialValues.imageUrl ?? ""}
            />
          </label>
          <div className="form-actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Add product"}
            </button>
            {editing && (
              <button
                className="button button-quiet"
                type="button"
                onClick={cancelEditing}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="panel product-admin-list">
          <h2>Product inventory</h2>
          {loading ? (
            <div className="loading-state">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="empty-state">No products yet.</div>
          ) : (
            <div className="inventory-list">
              {products.map((product) => (
                <article className="inventory-row" key={product.id}>
                  <div className="inventory-image">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt="" />
                    ) : (
                      <span>Fresh</span>
                    )}
                  </div>
                  <div className="inventory-info">
                    <strong>{product.name}</strong>
                    <span>{formatMoney(product.price)} - {product.stockQuantity} in stock</span>
                  </div>
                  <div className="inventory-actions">
                    <button className="text-button" type="button" onClick={() => startEditing(product)}>
                      Edit
                    </button>
                    <button className="text-button danger-text" type="button" onClick={() => removeProduct(product)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
