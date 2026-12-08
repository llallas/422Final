import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

export default function CatalogPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch("/products")
      .then(setProducts)
      .catch((err) => setStatusMsg(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleAddToCart(productId) {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      await apiFetch("/cart", {
        method: "POST",
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      await refreshCartCount();
      setStatusMsg("Added to cart.");
      setTimeout(() => setStatusMsg(""), 2000);
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">
            Everyday Essentials
          </h1>
          <p className="mt-1 text-stone-600">
            Curated desk, home, and trail gear.
          </p>
        </div>
        <input
          type="text"
          placeholder="Search catalog..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm focus:border-stone-900 focus:outline-none sm:w-64"
        />
      </div>

      {statusMsg && (
        <div className="mb-6 rounded-lg border border-stone-300 bg-stone-100 px-4 py-2.5 text-sm text-stone-800">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <p className="text-stone-500">Loading products...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
          {filtered.map((product) => (
            <div
              key={product.id}
              className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs transition hover:shadow-md">
              <Link to={`/products/${product.id}`}>
                <img
                  src={product.image}
                  alt={product.name}
                  className="aspect-square w-full object-cover"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/products/${product.id}`}
                      className="font-semibold text-stone-900 hover:underline">
                      {product.name}
                    </Link>
                    <span className="font-semibold text-stone-900">
                      ${product.price.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-stone-600">
                    {product.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between pt-2">
                  <span className="text-xs text-stone-500">
                    {product.stock > 0
                      ? `${product.stock} in stock`
                      : "Out of stock"}
                  </span>
                  <button
                    disabled={product.stock === 0}
                    onClick={() => handleAddToCart(product.id)}
                    className="cursor-pointer rounded-lg bg-stone-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300">
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
