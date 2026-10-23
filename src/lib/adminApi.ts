/**
 * Helper to retrieve Authorization headers for admin API requests.
 * Checks localStorage ('admin_token', 'token') and document cookies.
 */
export function getAdminAuthHeaders(
  customHeaders: Record<string, string> = {},
  isFormData: boolean = false
): Record<string, string> {
  const headers: Record<string, string> = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (typeof window !== 'undefined') {
    const token =
      localStorage.getItem('admin_token') ||
      localStorage.getItem('token') ||
      document.cookie
        .split('; ')
        .find((row) => row.startsWith('admin_token=') || row.startsWith('token='))
        ?.split('=')[1];

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  return { ...headers, ...customHeaders };
}

/**
 * Universal fetch wrapper that automatically attaches the admin Authorization token
 * to any internal API call (e.g., /api/admin/...).
 */
export async function adminFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const authHeaders = getAdminAuthHeaders({}, isFormData);

  const mergedHeaders = new Headers(init?.headers || {});

  // Add auth headers if not already explicitly provided
  Object.entries(authHeaders).forEach(([key, value]) => {
    if (!mergedHeaders.has(key)) {
      mergedHeaders.set(key, value);
    }
  });

  return fetch(input, {
    ...init,
    headers: mergedHeaders,
  });
}
