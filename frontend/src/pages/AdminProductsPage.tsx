import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../api/products";
import { uploadProductImage } from "../api/imageUpload";
import { useAdminAuth } from "../context/adminAuth";
import { useToast } from "../context/toast";
import { useProductEvents } from "../hooks/useProductEvents";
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
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [formKey, setFormKey] = useState(0);

  const upsertProduct = useCallback((product: Product) => {
    setProducts((current) => {
      const exists = current.some((item) => item.id === product.id);
      return exists
        ? current.map((item) => (item.id === product.id ? product : item))
        : [...current, product].sort((a, b) => a.id - b.id);
    });
  }, []);

  const removeProductFromList = useCallback(({ id }: { id: number }) => {
    setProducts((current) => current.filter((product) => product.id !== id));
  }, []);

  useProductEvents({
    onCreated: upsertProduct,
    onUpdated: upsertProduct,
    onDeleted: removeProductFromList,
  });

  useEffect(() => {
    let active = true;
    getProducts()
      .then((result) => {
        if (active) {
          setProducts((current) => {
            const productsById = new Map(
              result.map((product) => [product.id, product])
            );
            for (const product of current) {
              productsById.set(product.id, product);
            }
            return Array.from(productsById.values()).sort(
              (left, right) => left.id - right.id
            );
          });
        }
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

    const formData = new FormData(event.currentTarget);
    const product: ProductInput = {
      name: String(formData.get("name") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim() || null,
      price: Number(formData.get("price")),
      stockQuantity: Number(formData.get("stockQuantity")),
      imageUrl: String(formData.get("imageUrl") ?? "").trim() || null,
    };

    const action = editing ? "update" : "add";
    const confirmed = window.confirm(
      `Confirm ${action} product "${product.name}"?`
    );
    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const saved = editing
        ? await updateProduct(editing.id, product, authorization)
        : await createProduct(product, authorization);
      upsertProduct(saved);
      setEditing(null);
      setImageUrl("");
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
    if (
      !authorization ||
      !window.confirm(`Are you sure you want to permanently delete "${product.name}"?`)
    ) {
      return;
    }
    setError("");
    setNotice("");
    try {
      await deleteProduct(product.id, authorization);
      removeProductFromList({ id: product.id });
      if (editing?.id === product.id) {
        setEditing(null);
        setImageUrl("");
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
    setImageUrl(product.imageUrl ?? "");
    setFormKey((key) => key + 1);
  }

  function cancelEditing() {
    setEditing(null);
    setImageUrl("");
    setFormKey((key) => key + 1);
  }

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;

    setError("");
    setUploadingImage(true);
    try {
      const uploadedImageUrl = await uploadProductImage(file);
      setImageUrl(uploadedImageUrl);
      notify("Image uploaded. Save the product to apply it.");
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not upload image";
      setError(message);
      notify(message, "error");
    } finally {
      setUploadingImage(false);
    }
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
            <span>Upload image <small>(optional, max 5 MB)</small></span>
            <input
              type="file"
              accept="image/*"
              disabled={uploadingImage}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                void handleImageUpload(file);
              }}
            />
            <small>
              {uploadingImage
                ? "Uploading image..."
                : "Choose an image to upload to Cloudinary."}
            </small>
          </label>
          <label className="field">
            <span>Image URL <small>(optional)</small></span>
            <input
              name="imageUrl"
              type="url"
              placeholder="https://..."
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
            />
          </label>
          <div className="form-actions">
            <button
              className="button"
              type="submit"
              disabled={saving || uploadingImage}
            >
              {uploadingImage
                ? "Uploading image..."
                : saving
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Add product"}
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
                    <button
                      className="icon-action edit-action"
                      type="button"
                      aria-label={`Edit ${product.name}`}
                      title={`Edit ${product.name}`}
                      onClick={() => startEditing(product)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button
                      className="icon-action delete-action"
                      type="button"
                      aria-label={`Delete ${product.name}`}
                      title={`Delete ${product.name}`}
                      onClick={() => removeProduct(product)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="m19 6-1 14H6L5 6" />
                        <path d="M10 11v5M14 11v5" />
                      </svg>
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
