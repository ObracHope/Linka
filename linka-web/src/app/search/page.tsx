import HousingSearchForm from "@/components/Housing/HousingSearchForm";

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-bold text-[#2d3e50]">Tafuta Makazi</h1>
      <p className="mt-2 text-[#6c757d]">
        Chagua mkoa, wilaya, kata, mtaa na nyumba namba — data ya Tanzania nzima.
      </p>
      <div className="mt-8">
        <HousingSearchForm />
      </div>
    </div>
  );
}
