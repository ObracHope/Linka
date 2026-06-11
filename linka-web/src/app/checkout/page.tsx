"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, type CartItem } from "@/contexts/CartContext";
import api from "@/services/api";
import { DEMO_PHONE } from "@/lib/demo";

type PaymentMethod = {
  id: number;
  name: string;
  display_name: string;
  instruction?: string;
  supports_stk?: boolean;
};

type MethodsData = {
  mobile_money: PaymentMethod[];
  banks: PaymentMethod[];
  other: PaymentMethod[];
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, clearCart } = useCart();
  const [summary, setSummary] = useState<CartItem[]>([]);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const displayItems = orderPlaced ? summary : items;
  const displayTotal = displayItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const [methods, setMethods] = useState<MethodsData | null>(null);
  const [category, setCategory] = useState<"mobile_money" | "bank" | "other">("mobile_money");
  const [provider, setProvider] = useState("mpesa");
  const [phone, setPhone] = useState(DEMO_PHONE.replace(/^255/, "0"));
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [controlNumber, setControlNumber] = useState("");
  const pollRef = useRef(false);

  useEffect(() => {
    if (!api.getToken()) {
      router.push("/auth/login?next=/checkout");
      return;
    }
    api.getPaymentMethods()
      .then((res: { data: MethodsData }) => setMethods(res.data))
      .catch(() => setMethods(null));
  }, [router]);

  const pollPayment = async (paymentId: string) => {
    if (pollRef.current) return;
    pollRef.current = true;
    setPolling(true);
    for (let i = 0; i < 30; i++) {
      await sleep(2000);
      try {
        const st = await api.getPaymentStatus(paymentId) as { data: { status: string } };
        const status = st.data.status;
        if (status === "success" || status === "completed") {
          setMessage("Payment confirmed! Redirecting to orders...");
          setTimeout(() => router.push("/orders"), 1500);
          return;
        }
        if (status === "failed") {
          setError("Payment failed. Check your phone and try again.");
          return;
        }
      } catch {
        /* keep polling */
      }
    }
    setMessage("Payment still pending. Check your orders page later.");
    setTimeout(() => router.push("/orders"), 3000);
  };

  if (!items.length && !orderPlaced) {
    return (
      <div className="p-10 text-center">
        Cart is empty. <a href="/products" className="text-[#ff6b35]">Shop now</a>
      </div>
    );
  }

  const paymentType =
    category === "bank" ? "bank" : category === "other" ? (provider === "wallet" ? "wallet" : "cash") : "mobile_money";

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setControlNumber("");
    setMessage("");
    try {
      const formattedPhone = phone.startsWith("255") ? phone : `255${phone.replace(/^0/, "")}`;
      const res = await api.checkout({
        items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        delivery_address: { address, phone: formattedPhone },
        payment_method: { type: paymentType, provider, account: formattedPhone },
      }) as { data: Record<string, unknown> };

      const data = res.data;
      const status = String(data.status || "");

      setSummary([...items]);
      setOrderPlaced(true);
      clearCart();

      if (data.control_number) {
        setControlNumber(String(data.control_number));
        setMessage(String(data.instruction || "Pay using the control number above, then check Orders."));
        if (status === "pending") return;
      }

      if (status === "completed" || data.wallet_balance_after != null) {
        setMessage("Payment completed!");
        setTimeout(() => router.push("/orders"), 2000);
        return;
      }

      if (status === "awaiting_cash") {
        setMessage("Order confirmed — pay cash on delivery.");
        setTimeout(() => router.push("/orders"), 2500);
        return;
      }

      if (status === "pending" && data.payment_id) {
        setMessage(String(data.message || "STK push sent. Enter PIN on your phone."));
        await pollPayment(String(data.payment_id));
        return;
      }

      setMessage(String(data.message || "Order placed. Check your orders."));
      setTimeout(() => router.push("/orders"), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setLoading(false);
      setPolling(false);
    }
  };

  const currentList = methods
    ? category === "mobile_money"
      ? methods.mobile_money
      : category === "bank"
        ? methods.banks
        : methods.other
    : [];

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Checkout</h1>

      <div className="mt-6 rounded-xl border bg-white p-6">
        <p className="font-medium">Order summary</p>
        {displayItems.map((i) => (
          <div key={i.product_id} className="mt-2 flex justify-between text-sm">
            <span>{i.title} × {i.quantity}</span>
            <span>TZS {(i.price * i.quantity).toLocaleString()}</span>
          </div>
        ))}
        <div className="mt-4 flex justify-between border-t pt-4 font-bold">
          <span>Total</span>
          <span className="text-[#ff6b35]">TZS {displayTotal.toLocaleString()}</span>
        </div>
      </div>

      <form onSubmit={handlePay} className="mt-6 space-y-4">
        {error && <p className="rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {message && <p className="rounded bg-green-50 p-3 text-sm text-green-700">{message}</p>}
        {polling && <p className="text-sm text-[#6c757d]">Waiting for payment confirmation...</p>}
        {controlNumber && (
          <div className="rounded-xl border-2 border-[#ff6b35] bg-orange-50 p-6 text-center">
            <p className="text-sm font-medium">YOUR CONTROL NUMBER</p>
            <p className="mt-2 text-3xl font-bold tracking-widest">{controlNumber}</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium">Delivery address</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full rounded-lg border px-4 py-2"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Payment category</label>
          <div className="mt-2 flex gap-2">
            {(["mobile_money", "bank", "other"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCategory(c);
                  const list = methods?.[c === "other" ? "other" : c === "bank" ? "banks" : "mobile_money"];
                  if (list?.[0]) setProvider(list[0].name);
                }}
                className={`rounded-lg px-3 py-2 text-sm ${category === c ? "bg-[#ff6b35] text-white" : "border"}`}
              >
                {c === "mobile_money" ? "📱 Mobile" : c === "bank" ? "🏦 Bank" : "💵 Other"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Payment method</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="mt-1 w-full rounded-lg border px-4 py-2"
          >
            {currentList.map((m) => (
              <option key={m.name} value={m.name}>{m.display_name}</option>
            ))}
            {!currentList.length && (
              <>
                <option value="mpesa">M-Pesa</option>
                <option value="nmb">NMB Bank</option>
                <option value="cash">Cash on Delivery</option>
              </>
            )}
          </select>
        </div>

        {paymentType === "mobile_money" && provider !== "halopesa" && (
          <div>
            <label className="block text-sm font-medium">Phone number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0712345678"
              className="mt-1 w-full rounded-lg border px-4 py-2"
              required
            />
          </div>
        )}

        {!orderPlaced && (
          <button
            type="submit"
            disabled={loading || polling}
            className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white hover:bg-[#e55a28] disabled:opacity-50"
          >
            {loading || polling ? "Processing..." : `Pay TZS ${displayTotal.toLocaleString()}`}
          </button>
        )}
      </form>
    </div>
  );
}
