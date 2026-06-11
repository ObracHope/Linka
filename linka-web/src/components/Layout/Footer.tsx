import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-gray-200 bg-[#2d3e50] text-gray-200">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4 md:px-6">
        <div>
          <p className="text-xl font-bold text-white">LINKA</p>
          <p className="mt-2 text-sm text-gray-300">One marketplace for everything — buy, sell, rent, and work.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Marketplace</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/products">Products</Link></li>
            <li><Link href="/hostels">Housing</Link></li>
            <li><Link href="/jobs">Jobs</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">For Business</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/dashboard/seller">Seller Dashboard</Link></li>
            <li><Link href="/dashboard/landlord">Landlord Dashboard</Link></li>
            <li><Link href="/dashboard/admin">Admin Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Support</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/help">Help Center</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} LINKA. All rights reserved.
      </div>
    </footer>
  );
}
