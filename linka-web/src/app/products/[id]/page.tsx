"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/services/api";
import { useCart } from "@/contexts/CartContext";

type Product = {
  id: string;
  title: string;
  description?: string;
  price: number;
  condition?: string;
  location?: string;
  seller_name?: string;
  seller_rating?: number;
  seller_verified?: boolean;
  images?: { image_url: string; is_primary: boolean }[];
};

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getProduct(id)
      .then((res: { data: Product }) => setProduct(res.data))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="p-10 text-center">Loading...</div>;
  if (!product) return <div className="p-10 text-center">Product not found</div>;

  const image = product.images?.[0]?.image_url;

  const handleBuy = () => {
    addItem({
      product_id: product.id,
      title: product.title,
      price: Number(product.price),
      quantity: 1,
      image,
    });
    router.push("/cart");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <Link href="/products" className="text-sm text-[#ff6b35] hover:underline">← Back to marketplace</Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="aspect-square rounded-xl bg-gray-100">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={product.title} className="h-full w-full rounded-xl object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400">No image</div>
          )}
        </div>

        <div>
          <h1 className="text-3xl font-bold text-[#2d3e50]">{product.title}</h1>
          <p className="mt-4 text-3xl font-bold text-[#ff6b35]">TZS {Number(product.price).toLocaleString()}</p>

          <div className="mt-4 text-sm text-[#6c757d]">
            <p>Seller: {product.seller_name} {product.seller_verified && "✓"}</p>
            {product.seller_rating ? <p>Rating: ★ {product.seller_rating}</p> : null}
            {product.location && <p>📍 {product.location}</p>}
            {product.condition && <p>Condition: {product.condition}</p>}
          </div>

          <p className="mt-6 text-[#212529]">{product.description || "No description provided."}</p>

          <div className="mt-8 flex gap-4">
            <button
              onClick={handleBuy}
              className="flex-1 rounded-lg bg-[#ff6b35] py-3 font-semibold text-white hover:bg-[#e55a28]"
            >
              Buy Now
            </button>
            <button
              onClick={handleBuy}
              className="flex-1 rounded-lg border border-[#ff6b35] py-3 font-semibold text-[#ff6b35] hover:bg-orange-50"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
