import Link from "next/link";
import ProductCard from "@/components/Product/ProductCard";
import HousingSearchForm from "@/components/Housing/HousingSearchForm";

const categories = [
  { href: "/products", icon: "🛍️", label: "Buy & Sell" },
  { href: "/properties", icon: "🏠", label: "Rentals" },
  { href: "/hostels", icon: "🛏️", label: "Hostels" },
  { href: "/jobs", icon: "💼", label: "Jobs" },
];

async function getFeaturedProducts() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
  try {
    const res = await fetch(`${base}/products?limit=4`, { next: { revalidate: 60 } });
    const json = await res.json();
    return json.data?.products || [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const featured = await getFeaturedProducts();
  return (
    <div>
      <section className="bg-gradient-to-br from-[#2d3e50] to-[#1a2634] px-4 py-20 text-white md:px-6">
        <div className="mx-auto max-w-7xl text-center">
          <h1 className="text-4xl font-bold md:text-5xl" style={{ fontFamily: "var(--font-poppins)" }}>
            Buy. Sell. Rent. Work.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-300">
            Everything in one place — marketplace, housing, jobs, freelancers, events, and mobile money payments.
          </p>
          <div className="mx-auto mt-8 max-w-2xl text-left">
            <HousingSearchForm compact />
            <p className="mt-3 text-center text-sm text-gray-400">
              Au{" "}
              <Link href="/products" className="text-[#ff6b35] hover:underline">
                tafuta bidhaa
              </Link>
              {" · "}
              <Link href="/search" className="text-[#ff6b35] hover:underline">
                ukurasa kamili wa utafutaji
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <h2 className="text-2xl font-bold text-[#2d3e50]">Popular Categories</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.href}
              href={cat.href}
              className="flex flex-col items-center rounded-xl border border-gray-200 bg-white p-6 text-center transition hover:border-[#ff6b35] hover:shadow-md"
            >
              <span className="text-3xl">{cat.icon}</span>
              <span className="mt-2 text-sm font-medium">{cat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#2d3e50]">Featured Products</h2>
            <Link href="/products" className="text-sm font-medium text-[#ff6b35] hover:underline">
              View all →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.length ? (
              featured.map((product: { id: string; title: string; price: number; location?: string; seller_rating?: number; image?: string }) => (
                <ProductCard key={product.id} product={product} />
              ))
            ) : (
              <p className="col-span-full text-center text-[#6c757d]">No products yet. Run seed or add listings.</p>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
        <h2 className="text-center text-2xl font-bold text-[#2d3e50]">Why Choose LINKA?</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            "Secure payments via M-Pesa, Airtel & Tigo",
            "Buyer protection with escrow",
            "Verified sellers & landlords",
            "Real-time hostel availability",
          ].map((item) => (
            <div key={item} className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm">
              ✓ {item}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
