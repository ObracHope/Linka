import ProductCard from "@/components/Product/ProductCard";

async function getProducts() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
  try {
    const res = await fetch(`${base}/products`, { next: { revalidate: 60 } });
    const json = await res.json();
    return json.data?.products || [];
  } catch {
    return [];
  }
}

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Marketplace</h1>
      <p className="mt-2 text-[#6c757d]">Browse products from verified sellers across Tanzania.</p>

      {products.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-gray-300 p-12 text-center text-[#6c757d]">
          No products yet. Start the API and add listings from the seller dashboard.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product: { id: string; title: string; price: number; image?: string; location?: string; seller_rating?: number }) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
