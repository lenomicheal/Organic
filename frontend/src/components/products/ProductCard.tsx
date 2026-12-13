import { Link } from "react-router-dom";
import { useCart } from "../../context/cart";
import { useToast } from "../../context/toast";
import type { Product } from "../../types/product";
import { formatMoney } from "../../utils/format";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { notify } = useToast();
  const inStock = product.stockQuantity > 0;

  return (
    <article className="product-card">
      <Link className="product-image-link" to={`/products/${product.id}`}>
        {product.imageUrl ? (
          <img
            className="product-image"
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
          />
        ) : (
          <div className="product-image product-image-placeholder" aria-hidden="true">
            <span>Fresh</span>
          </div>
        )}
      </Link>
      <div className="product-card-body">
        <div className="product-card-heading">
          <Link className="product-name" to={`/products/${product.id}`}>
            {product.name}
          </Link>
          <span className="product-price">{formatMoney(product.price)}</span>
        </div>
        <p className="product-description">
          {product.description || "A fresh pick for your everyday table."}
        </p>
        <div className="product-card-actions">
          <span className={inStock ? "stock-label available" : "stock-label unavailable"}>
            <span className="stock-dot" />
            {inStock ? `${product.stockQuantity} available` : "Out of stock"}
          </span>
          <button
            className="button button-small"
            type="button"
            onClick={() => {
              addItem(product);
              notify(`${product.name} added to cart`);
            }}
            disabled={!inStock}
          >
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
