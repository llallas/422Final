import { useEffect, useState, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";

export default function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const { refreshCartCount } = useAuth();
  const confirmedRef = useRef(false);

  useEffect(() => {
    if (!sessionId || confirmedRef.current) return;
    confirmedRef.current = true;

    apiFetch("/orders/confirm", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    })
      .then((data) => {
        setOrder(data);
        refreshCartCount();
      })
      .catch((err) => setError(err.message));
  }, [sessionId]);

  if (!sessionId) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <p className="text-red-600">Missing checkout session ID.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-xl border border-stone-200 bg-white p-8">
        {error ? (
          <>
            <h1 className="text-2xl font-bold text-red-700">
              Verification Issue
            </h1>
            <p className="mt-2 text-sm text-stone-600">{error}</p>
          </>
        ) : !order ? (
          <p className="text-stone-600">
            Confirming your payment with Stripe...
          </p>
        ) : (
          <>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              Payment Verified
            </span>
            <h1 className="mt-3 text-2xl font-bold text-stone-900">
              Thank you for your order!
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Order #{order.id} has been saved to your account.
            </p>

            <div className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between py-3 text-sm">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="font-medium">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between font-bold text-stone-900">
              <span>Total Paid</span>
              <span>${order.totalAmount.toFixed(2)}</span>
            </div>

            <div className="mt-8 flex gap-3">
              <Link
                to="/orders"
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white">
                View Order History
              </Link>
              <Link
                to="/"
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700">
                Continue Shopping
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
