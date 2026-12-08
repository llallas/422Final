import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

export default function CartPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const { refreshCartCount } = useAuth();

  async function loadCart() {
    try {
      const data = await apiFetch("/cart");
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function updateQuantity(itemId, newQty) {
    try {
      setError("");
      await apiFetch(`/cart/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity: newQty }),
      });
      await loadCart();
      await refreshCartCount();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeItem(itemId) {
    try {
      setError("");
      await apiFetch(`/cart/${itemId}`, { method: "DELETE" });
      await loadCart();
      await refreshCartCount();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCheckout() {
    setCheckingOut(true);
    setError("");
    try {
      const data = await apiFetch("/create-checkout-session", {
        method: "POST",
      });
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
      setCheckingOut(false);
    }
  }

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  if (loading) {
    return (
      <p className="mx-auto max-w-4xl px-4 py-12 text-stone-500">
        Loading cart...
      </p>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-stone-900">Your Cart</h1>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-stone-200 bg-white p-8 text-center">
          <p className="text-stone-600">Your cart is currently empty.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-4">
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="h-20 w-20 rounded-lg object-cover"
                />
                <div className="flex-1">
                  <Link
                    to={`/products/${item.product.id}`}
                    className="font-semibold text-stone-900 hover:underline">
                    {item.product.name}
                  </Link>
                  <p className="text-sm text-stone-600">
                    ${item.product.price.toFixed(2)} each
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="h-7 w-7 cursor-pointer rounded border border-stone-300 text-sm hover:bg-stone-100">
                      −
                    </button>
                    <span className="w-6 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.product.stock}
                      className="h-7 w-7 cursor-pointer rounded border border-stone-300 text-sm hover:bg-stone-100">
                      +
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="ml-3 cursor-pointer text-xs text-red-600 hover:underline">
                      Remove
                    </button>
                  </div>
                </div>
                <div className="font-semibold text-stone-900">
                  ${(item.product.price * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-stone-900">
              Order Summary
            </h2>
            <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 font-semibold text-stone-900">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Test mode checkout via Stripe (no real charge).
            </p>
            <button
              onClick={handleCheckout}
              disabled={checkingOut}
              className="mt-5 w-full cursor-pointer rounded-lg bg-stone-900 py-3 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50">
              {checkingOut
                ? "Redirecting to Stripe..."
                : "Checkout with Stripe"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
