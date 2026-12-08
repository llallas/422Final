import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch(`/products/${id}`)
      .then(setProduct)
      .catch((err) => setError(err.message));
  }, [id]);

  async function handleAdd() {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      setError("");
      await apiFetch("/cart", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      await refreshCartCount();
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (err) {
      setError(err.message);
    }
  }

  if (error && !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <p className="text-red-600">{error}</p>
        <Link to="/" className="mt-4 inline-block text-sm underline">
          Back to catalog
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <p className="mx-auto max-w-4xl px-4 py-12 text-stone-500">Loading...</p>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/" className="text-sm text-stone-600 hover:text-stone-900">
        ← Back to catalog
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
        <img
          src={product.image}
          alt={product.name}
          className="aspect-square w-full rounded-xl border border-stone-200 object-cover"
        />

        <div className="flex flex-col justify-center">
          <h1 className="text-3xl font-bold text-stone-900">{product.name}</h1>
          <p className="mt-2 text-2xl font-semibold text-stone-800">
            ${product.price.toFixed(2)}
          </p>
          <p className="mt-4 leading-relaxed text-stone-600">
            {product.description}
          </p>
          <p className="mt-4 text-sm text-stone-500">
            Availability: {product.stock} in stock
          </p>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {added && (
            <p className="mt-3 text-sm text-emerald-700">Added to your cart!</p>
          )}

          <div className="mt-6 flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={product.stock}
              value={qty}
              onChange={(e) => {
                const next = Number(e.target.value);
                setQty(
                  Number.isFinite(next)
                    ? Math.min(product.stock, Math.max(1, Math.floor(next)))
                    : 1,
                );
              }}
              className="w-20 rounded-lg border border-stone-300 px-3 py-2 text-center"
            />
            <button
              disabled={product.stock === 0}
              onClick={handleAdd}
              className="cursor-pointer rounded-lg bg-stone-900 px-6 py-2.5 font-medium text-white hover:bg-stone-800 disabled:bg-stone-300">
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
