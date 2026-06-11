import { setStoredUser, type LinkaUser } from "@/lib/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

type RequestOptions = RequestInit & { token?: string | null };

class ApiService {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (typeof window !== "undefined") {
      if (token) localStorage.setItem("linka_token", token);
      else {
        localStorage.removeItem("linka_token");
        setStoredUser(null);
      }
    }
  }

  setUser(user: LinkaUser | null) {
    setStoredUser(user);
  }

  getToken() {
    if (this.token) return this.token;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("linka_token");
    }
    return this.token;
  }

  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    const token = options.token ?? this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  }

  register(userData: object) {
    return this.request("/auth/register", { method: "POST", body: JSON.stringify(userData) });
  }

  verifyOtp(phone: string, code: string) {
    return this.request("/auth/verify-otp", { method: "POST", body: JSON.stringify({ phone, code }) });
  }

  login(identifier: string, password: string) {
    return this.request("/auth/login", { method: "POST", body: JSON.stringify({ identifier, password }) });
  }

  getProducts(filters: Record<string, string | number> = {}) {
    const query = new URLSearchParams(filters as Record<string, string>).toString();
    return this.request(`/products?${query}`);
  }

  getProduct(id: string) {
    return this.request(`/products/${id}`);
  }

  createProduct(data: object) {
    return this.request("/products", { method: "POST", body: JSON.stringify(data) });
  }

  getJob(id: string) {
    return this.request(`/jobs/${id}`);
  }

  createOrder(orderData: object) {
    return this.request("/orders", { method: "POST", body: JSON.stringify(orderData) });
  }

  getProfile() {
    return this.request("/users/me");
  }

  getProperties(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/properties?${query}`);
  }

  getProperty(id: string) {
    return this.request(`/properties/${id}`);
  }

  bookProperty(id: string, data: object) {
    return this.request(`/properties/${id}/book`, { method: "POST", body: JSON.stringify(data) });
  }

  getRegions() {
    return this.request("/locations/regions");
  }

  getDistricts(regionId: string) {
    return this.request(`/locations/regions/${regionId}/districts`);
  }

  getWards(districtId: string) {
    return this.request(`/locations/districts/${districtId}/wards`);
  }

  getStreets(wardId: string) {
    return this.request(`/locations/wards/${wardId}/streets`);
  }

  searchLocations(q: string) {
    return this.request(`/locations/search?q=${encodeURIComponent(q)}`);
  }

  getHostels(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/hostels?${query}`);
  }

  searchHostels(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/hostels/search?${query}`);
  }

  searchProperties(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/properties/search?${query}`);
  }

  createHostel(data: object) {
    return this.request("/hostels", { method: "POST", body: JSON.stringify(data) });
  }

  createProperty(data: object) {
    return this.request("/properties", { method: "POST", body: JSON.stringify(data) });
  }

  getHostel(id: string) {
    return this.request(`/hostels/${id}`);
  }

  createHostelBooking(data: object) {
    return this.request("/hostel/bookings", { method: "POST", body: JSON.stringify(data) });
  }

  getPaymentMethods() {
    return this.request("/payments/methods");
  }

  checkout(data: object) {
    return this.request("/checkout", { method: "POST", body: JSON.stringify(data) });
  }

  getWalletBalance() {
    return this.request("/wallet/balance");
  }

  async uploadFile(file: File, type: "product_image" | "cv") {
    const formData = new FormData();
    formData.append("file", file);
    const token = this.getToken();
    const response = await fetch(`${API_BASE_URL}/uploads?type=${type}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Upload failed");
    return data as { data: { url: string; key: string } };
  }

  getJobs(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/jobs?${query}`);
  }

  getOrders() {
    return this.request("/orders");
  }

  initiatePayment(orderId: string, phone: string, provider = "mpesa") {
    return this.request(`/orders/${orderId}/payment`, {
      method: "POST",
      body: JSON.stringify({ provider, phone }),
    });
  }

  getPaymentStatus(paymentId: string) {
    return this.request(`/payments/${paymentId}/status`);
  }

  getSellerDashboard<T = unknown>() {
    return this.request<T>("/seller/dashboard");
  }

  applyForJob(jobId: string, data: { cv_url: string; cover_letter?: string }) {
    return this.request(`/jobs/${jobId}/apply`, { method: "POST", body: JSON.stringify(data) });
  }

  getAdminDashboard<T = unknown>() {
    return this.request<T>("/admin/analytics/dashboard");
  }

  getAdminUsers(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/admin/users?${query}`);
  }

  suspendUser(userId: string, data: { reason?: string; duration_days?: number }) {
    return this.request(`/admin/users/${userId}/suspend`, { method: "PUT", body: JSON.stringify(data) });
  }

  activateUser(userId: string) {
    return this.request(`/admin/users/${userId}/activate`, { method: "PUT", body: JSON.stringify({}) });
  }

  getAdminTransactions(filters: Record<string, string> = {}) {
    const query = new URLSearchParams(filters).toString();
    return this.request(`/admin/transactions?${query}`);
  }

  getAdminProducts() {
    return this.request("/admin/products");
  }

  updateProductStatus(productId: string, status: string) {
    return this.request(`/admin/products/${productId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  }

  createJob(data: object) {
    return this.request("/jobs", { method: "POST", body: JSON.stringify(data) });
  }
}

const api = new ApiService();
export default api;
