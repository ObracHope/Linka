import Link from "next/link";

type Product = {
  id: string;
  title: string;
  price: number;
  image?: string;
  location?: string;
  seller_rating?: number;
};

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.id}`}
      className="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="aspect-square bg-gray-100">
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image} alt={product.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400">No image</div>
        )}
      </div>
      <div className="p-4">
        <h3 className="line-clamp-2 font-medium text-[#212529] group-hover:text-[#ff6b35]">{product.title}</h3>
        <p className="mt-1 text-lg font-bold text-[#ff6b35]">TZS {product.price.toLocaleString()}</p>
        <div className="mt-2 flex items-center justify-between text-xs text-[#6c757d]">
          <span>{product.location || "Tanzania"}</span>
          {product.seller_rating ? <span>★ {product.seller_rating}</span> : null}
        </div>
      </div>
    </Link>
  );
}
