"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/services/api";

export default function NewProductPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("Dar es Salaam");
  const [condition, setCondition] = useState("like_new");
  const [categoryId, setCategoryId] = useState("1");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    if (!api.getToken()) {
      router.push("/auth/login");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await api.uploadFile(file, "product_image");
        urls.push(res.data.url);
      }
      setImageUrls((prev) => [...prev, ...urls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.createProduct({
        title,
        description,
        price: parseFloat(price),
        category_id: parseInt(categoryId, 10),
        condition,
        location,
        images: imageUrls,
      });
      setMessage("Product listed successfully!");
      setTimeout(() => router.push("/dashboard/seller"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/dashboard/seller" className="text-sm text-[#ff6b35] hover:underline">
        ← Back to dashboard
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-[#2d3e50]">List a Product</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {error && <p className="rounded bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {message && <p className="rounded bg-green-50 p-3 text-sm text-green-700">{message}</p>}

        <div>
          <label className="block text-sm font-medium">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-lg border px-4 py-2"
            required
            minLength={3}
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border px-4 py-2"
            rows={4}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Price (TZS)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-2"
              required
              min={1}
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-2"
            >
              <option value="1">Electronics</option>
              <option value="2">Fashion</option>
              <option value="3">Home & Living</option>
              <option value="4">Books & Media</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-2"
            >
              <option value="new">New</option>
              <option value="like_new">Like New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="poor">Poor</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-lg border px-4 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Product images</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleImages}
            disabled={uploading}
            className="mt-1 w-full text-sm"
          />
          {uploading && <p className="mt-1 text-sm text-[#6c757d]">Uploading...</p>}
          {imageUrls.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {imageUrls.map((url) => (
                <img key={url} src={url} alt="" className="h-20 w-20 rounded-lg border object-cover" />
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || uploading}
          className="w-full rounded-lg bg-[#ff6b35] py-3 font-semibold text-white hover:bg-[#e55a28] disabled:opacity-50"
        >
          {loading ? "Publishing..." : "Publish Listing"}
        </button>
      </form>
    </div>
  );
}
