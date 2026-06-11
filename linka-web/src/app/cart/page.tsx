"use client";

import Link from "next/link";
import { useCart } from "@/contexts/CartContext";

export default function CartPage() {
  const { items, updateQuantity, removeItem, total } = useCart();

  if (!items.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link href="/products" className="mt-4 inline-block text-[#ff6b35] hover:underline">
          Browse products →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Shopping Cart</h1>

      <div className="mt-8 space-y-4">
        {items.map((item) => (
          <div key={item.product_id} className="flex items-center justify-between rounded-xl border bg-white p-4">
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-[#ff6b35]">TZS {item.price.toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                className="h-8 w-8 rounded border"
              >
                −
              </button>
              <span>{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                className="h-8 w-8 rounded border"
              >
                +
              </button>
              <button onClick={() => removeItem(item.product_id)} className="text-sm text-red-500">
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-xl border bg-white p-6">
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span className="text-[#ff6b35]">TZS {total.toLocaleString()}</span>
        </div>
        <Link
          href="/checkout"
          className="mt-4 block rounded-lg bg-[#ff6b35] py-3 text-center font-semibold text-white hover:bg-[#e55a28]"
        >
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
