import { BiteFilterState, CartState, SelectedCustomisation } from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: options?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.error || data?.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getCustomers() {
    return request<{
      customers: any[];
      campuses: any[];
      simulation: { simulatedHour: number; occasion: string };
    }>('/api/customers');
  },

  getBitesFeed(params: {
    customerId: string;
    campusId: string;
    filters: BiteFilterState;
    simulatedHour?: number;
    occasion?: string;
    dineoutOnly?: boolean;
  }) {
    const qs = new URLSearchParams();
    qs.set('customerId', params.customerId);
    qs.set('campusId', params.campusId);
    if (params.filters.maxBudget !== null) qs.set('maxBudget', String(params.filters.maxBudget));
    if (params.filters.maxEta !== null) qs.set('maxEta', String(params.filters.maxEta));
    if (params.filters.dietary) qs.set('dietary', params.filters.dietary);
    if (params.filters.proteinMode) qs.set('proteinMode', 'true');
    if (params.filters.lateNight) qs.set('lateNight', 'true');
    if (params.filters.examNight) qs.set('examNight', 'true');
    if (params.filters.matchNight) qs.set('matchNight', 'true');
    if (params.filters.sweetMode) qs.set('sweetMode', 'true');
    if (params.filters.trendingOnly) qs.set('trendingOnly', 'true');
    if (params.filters.searchQuery) qs.set('q', params.filters.searchQuery);
    if (params.filters.competitionPreset) qs.set('competitionPreset', 'true');
    if (params.dineoutOnly) qs.set('dineoutOnly', 'true');
    if (params.simulatedHour !== undefined) qs.set('simulatedHour', String(params.simulatedHour));
    if (params.occasion) qs.set('occasion', params.occasion);
    return request<any>(`/api/bites?${qs.toString()}`);
  },

  getCollections(campusId: string) {
    return request<{ campus_id: string; collections: any[] }>(`/api/collections?campusId=${encodeURIComponent(campusId)}`);
  },

  getRestaurants(params: { campusId: string; q?: string; vegOnly?: boolean; maxEta?: number | null; maxBudget?: number | null }) {
    const qs = new URLSearchParams({ campusId: params.campusId });
    if (params.q) qs.set('q', params.q);
    if (params.vegOnly) qs.set('vegOnly', 'true');
    if (params.maxEta) qs.set('maxEta', String(params.maxEta));
    if (params.maxBudget) qs.set('maxBudget', String(params.maxBudget));
    return request<{ campus_id: string; restaurants: any[] }>(`/api/restaurants?${qs.toString()}`);
  },

  getRestaurantDetail(id: string, campusId: string) {
    return request<any>(`/api/restaurants/${encodeURIComponent(id)}?campusId=${encodeURIComponent(campusId)}`);
  },

  getGroupCombos(params: { campusId: string; groupSize: number; maxBudget?: number | null; cuisine?: string }) {
    const qs = new URLSearchParams({
      campusId: params.campusId,
      groupSize: String(params.groupSize),
    });
    if (params.maxBudget) qs.set('maxBudget', String(params.maxBudget));
    if (params.cuisine) qs.set('cuisine', params.cuisine);
    return request<any>(`/api/groups?${qs.toString()}`);
  },

  getCart(sessionId: string, customerId: string, campusId: string) {
    return request<CartState>(
      `/api/cart?sessionId=${encodeURIComponent(sessionId)}&customerId=${encodeURIComponent(customerId)}&campusId=${encodeURIComponent(campusId)}`
    );
  },

  addToCart(body: {
    sessionId: string;
    dishId: string;
    quantity?: number;
    selectedOptions?: SelectedCustomisation[];
    replaceCart?: boolean;
    customerId: string;
    campusId: string;
  }) {
    return request<CartState>('/api/cart/add', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  updateCartQty(cartItemId: string, body: { sessionId: string; quantity: number; customerId: string; campusId: string }) {
    return request<CartState>(`/api/cart/${encodeURIComponent(cartItemId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  clearCart(sessionId: string, customerId: string, campusId: string) {
    return request<CartState>(
      `/api/cart?sessionId=${encodeURIComponent(sessionId)}&customerId=${encodeURIComponent(customerId)}&campusId=${encodeURIComponent(campusId)}`,
      { method: 'DELETE' }
    );
  },

  checkout(body: {
    sessionId: string;
    customerId: string;
    campusId: string;
    discoveryMode: 'bites' | 'traditional';
    paymentMethod: string;
  }) {
    return request<any>('/api/checkout', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getDemoOrders(customerId: string) {
    return request<{ orders: any[] }>(`/api/orders?customerId=${encodeURIComponent(customerId)}`);
  },

  getSavedBites(customerId: string) {
    return request<{ saved: any[] }>(`/api/saved?customerId=${encodeURIComponent(customerId)}`);
  },

  toggleSaveBite(body: { customerId: string; biteId: string; dishId: string; sessionId: string; discoveryMode: string }) {
    return request<{ saved: boolean; biteId: string }>('/api/saved', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  dismissBite(body: {
    customerId: string;
    biteId?: string;
    dishId?: string;
    restaurantId?: string;
    reason: string;
    sessionId: string;
  }) {
    return request<{ dismissed: boolean }>('/api/dismiss', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  logEvent(body: {
    session_id: string;
    customer_id?: string;
    dish_id?: string;
    bite_id?: string;
    restaurant_id?: string;
    event_type: string;
    discovery_mode: 'bites' | 'traditional';
    active_filters?: string;
    metadata?: Record<string, any>;
  }) {
    return request<any>('/api/events', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getAnalyticsSummary(sessionId?: string) {
    const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
    return request<any>(`/api/analytics/summary${qs}`);
  },

  getHistoricalAnalytics() {
    return request<any>('/api/analytics/historical');
  },

  activateCompetitionPreset(sessionId: string) {
    return request<any>('/api/demo/competition-preset', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
  },

  resetDemoDatabase() {
    return request<any>('/api/demo/reset', { method: 'POST' });
  },

  updateSimulation(simulatedHour: number, occasion: string) {
    return request<any>('/api/demo/simulation', {
      method: 'POST',
      body: JSON.stringify({ simulatedHour, occasion }),
    });
  },

  getAdminStatus() {
    return request<any>('/api/admin/status');
  },

  getAdminSchema() {
    return request<any>('/api/admin/schema');
  },

  stageSqlFile(formData: FormData) {
    return request<any>('/api/admin/sql/stage', {
      method: 'POST',
      body: formData,
    });
  },

  stageSqlText(sqlText: string, fileName: string) {
    return request<any>('/api/admin/sql/stage', {
      method: 'POST',
      body: JSON.stringify({ sqlText, fileName }),
    });
  },

  confirmSqlImport(body: {
    stagingId: string;
    fileName: string;
    detectedDialect: string;
    mappings: any[];
    replaceExisting: boolean;
  }) {
    return request<any>('/api/admin/sql/confirm', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getAdminMedia() {
    return request<any>('/api/admin/media');
  },

  uploadAdminMedia(formData: FormData) {
    return request<any>('/api/admin/media/upload', {
      method: 'POST',
      body: formData,
    });
  },

  toggleAdminMedia(biteId: string, active: boolean) {
    return request<any>(`/api/admin/media/${encodeURIComponent(biteId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
  },
};
