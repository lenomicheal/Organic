import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProduct } from "../api/products";
import { useCart } from "../context/cart";
import { useToast } from "../context/toast";
import type { Product } from "../types/product";
import { formatMoney } from "../utils/format";

export function ProductDetailsPage() {
  const { id } = useParams();
  const productId = Number(id);
  const validProductId = Number.isInteger(productId) && productId > 0;
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();
  const { notify } = useToast();

  useEffect(() => {
    if (!validProductId) return;

    let active = true;
    getProduct(productId)
      .then((result) => {
        if (active) setProduct(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load product");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, validProductId]);

  if (!validProductId) {
    return (
      <div className="page-container page-section">
        <div className="alert alert-error">Product not found</div>
        <Link className="text-link" to="/products">Back to products</Link>
      </div>
    );
  }
  if (loading) return <div className="page-container loading-state">Loading product...</div>;
  if (error || !product) {
    return (
      <div className="page-container page-section">
        <div className="alert alert-error">{error || "Product not found"}</div>
        <Link className="text-link" to="/products">Back to products</Link>
      </div>
    );
  }

  return (
    <section className="page-container page-section">
      <Link className="text-link" to="/products">All products</Link>
      <div className="product-detail">
        <div className="detail-image">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} />
          ) : (
            <div className="product-image-placeholder">Fresh pick</div>
          )}
        </div>
        <div className="detail-copy">
          <span className="eyebrow">Organic selection</span>
          <h1>{product.name}</h1>
          <p>{product.description || "A fresh pick for your everyday table."}</p>
          <strong className="detail-price">{formatMoney(product.price)}</strong>
          <span className={product.stockQuantity > 0 ? "stock-label available" : "stock-label unavailable"}>
            <span className="stock-dot" />
            {product.stockQuantity > 0
              ? `${product.stockQuantity} available`
              : "Out of stock"}
          </span>
          <button
            className="button"
            type="button"
            disabled={product.stockQuantity <= 0}
            onClick={() => {
              addItem(product);
              notify(`${product.name} added to cart`);
            }}
          >
            Add to cart
          </button>
        </div>
      </div>
    </section>
  );
}
