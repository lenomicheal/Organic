import { useEffect, useMemo, useState } from "react";
import { getProducts } from "../api/products";
import { ProductGrid } from "../components/products/ProductGrid";
import type { Product } from "../types/product";

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        (product.description ?? "").toLowerCase().includes(query)
    );
  }, [products, search]);

  return (
    <section className="page-container page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Shop our organic products</span>
          <h1>Everyday favourites</h1>
        </div>
        <label className="search-field">
          <span className="sr-only">Search products</span>
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span aria-hidden="true" className="search-icon" />
        </label>
      </div>

      {loading ? (
        <div className="loading-state" role="status">Loading products...</div>
      ) : error ? (
        <div className="alert alert-error" role="alert">{error}</div>
      ) : (
        <ProductGrid products={filteredProducts} />
      )}
    </section>
  );
}
