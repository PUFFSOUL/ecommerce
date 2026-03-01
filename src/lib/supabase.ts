import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '/utils/supabase/info';

interface ApiCallOptions extends RequestInit {
  headers?: Record<string, string>;
}

// We don't use the Supabase client for auth - we manage tokens manually
// This client is only for reference if needed for other Supabase features
export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
  {
    auth: {
      persistSession: false, // Don't persist - we handle tokens manually
      autoRefreshToken: false,
      detectSessionInUrl: false,
    }
  }
);

export const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-eba3bb87`;

// Helper to refresh access token
async function refreshToken(): Promise<string | null> {
  console.log('🔄 [apiCall] Token refresh requested');
  const refreshToken = localStorage.getItem('refreshToken');
  
  if (!refreshToken) {
    console.log('⚠️ [apiCall] No refresh token available - session expired');
    // Clear expired access token
    localStorage.removeItem('accessToken');
    return null;
  }

  try {
    console.log('🔄 [apiCall] Attempting Supabase refreshSession...');
    const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });

    if (error) {
      console.log('❌ [apiCall] Token refresh failed:', error.message);
      // Clear expired tokens
      console.log('🧹 Clearing expired tokens from localStorage');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      return null;
    }

    if (data?.session?.access_token) {
      console.log('✅ [apiCall] Token refreshed successfully');
      const newAccessToken = data.session.access_token;
      const newRefreshToken = data.session.refresh_token;
      
      // Update stored tokens
      localStorage.setItem('accessToken', newAccessToken);
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }
      
      console.log('✅ [apiCall] New access token stored');
      return newAccessToken;
    }

    console.log('❌ [apiCall] No access token in refresh response');
    // Clear expired tokens
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    return null;
  } catch (error) {
    console.log('❌ [apiCall] Exception during token refresh:', error);
    // Clear expired tokens
    console.log('🧹 Clearing expired tokens from localStorage');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    return null;
  }
}

// Helper to make authenticated API calls
export async function apiCall(endpoint: string, options: ApiCallOptions = {}, retryCount = 0): Promise<any> {
  const url = `https://${projectId}.supabase.co/functions/v1/make-server-eba3bb87${endpoint}`;
  
  // Public endpoints that don't need authentication
  const publicEndpoints = ['/products', '/categories', '/contact/info', '/blog'];
  const isPublicEndpoint = publicEndpoints.some(pub => endpoint.startsWith(pub));
  
  // Get access token from localStorage (customer) or use anon key for public endpoints
  const accessToken = !isPublicEndpoint ? localStorage.getItem('accessToken') : null;
  const token = accessToken || publicAnonKey;
  
  // Only log on first attempt to reduce console noise
  if (retryCount === 0) {
    console.log('🌐 API Call:', endpoint, options.method || 'GET');
    console.log('Token present:', !!accessToken);
    console.log('Token starts with customer_:', accessToken?.startsWith('customer_'));
  }
  
  // Prepare headers based on token type
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers as Record<string, string>,
  };
  
  // Use custom header for customer tokens to avoid Supabase JWT validation
  // This is the same approach we use for admin tokens
  if (accessToken && accessToken.startsWith('customer_')) {
    console.log('✅ Using X-Customer-Token header for custom token');
    console.log('Token (first 50 chars):', accessToken.substring(0, 50));
    console.log('PublicAnonKey (first 50 chars):', publicAnonKey.substring(0, 50));
    headers['X-Customer-Token'] = accessToken;
    // Still send publicAnonKey in Authorization to satisfy Supabase
    headers['Authorization'] = `Bearer ${publicAnonKey}`;
    console.log('Headers being sent:', Object.keys(headers));
  } else {
    console.log('Using Authorization header for standard token');
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  try {
    console.log('Fetching...');
    
    // Create timeout promise
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout - the server is taking too long to respond')), 15000); // 15 second timeout
    });
    
    // Race between fetch and timeout
    const response = await Promise.race([
      fetch(url, {
        ...options,
        headers,
      }),
      timeoutPromise
    ]) as Response;
    
    // Only log response details on retries or errors
    if (retryCount > 0 || !response.ok) {
      console.log('Response status:', response.status);
    }
    
    // Try to parse response as JSON
    let data;
    try {
      const text = await response.text();
      data = text ? JSON.parse(text) : {};
    } catch (parseError) {
      console.error('Failed to parse response:', parseError);
      throw new Error('Invalid response from server - expected JSON');
    }
    
    console.log('Parsed data:', data);
    
    // NO TOKEN EXPIRATION HANDLING - If we get 401, it's a real auth issue, not expiration
    // The server will accept any valid JWT token without checking expiration
    if (response.status === 401) {
      console.log('⚠️ 401 Unauthorized - authentication issue');
      // Don't try to refresh or throw session expired error
      // Just throw a generic error
      const errorMsg = data.error || data.message || 'Unauthorized';
      throw new Error(errorMsg);
    }
    
    if (!response.ok) {
      console.error('API Error Response:', data);
      const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
      console.log('Throwing error:', errorMsg);
      throw new Error(errorMsg);
    }
    
    console.log('===== API CALL SUCCESS =====');
    return data;
  } catch (error) {
    console.error('❌ API call failed:', endpoint);
    console.error('Error:', error instanceof Error ? error.message : String(error));
    throw error;
  }
}

// Helper specifically for admin API calls
export async function adminApiCall(
  endpoint: string,
  options: RequestInit = {}
) {
  const adminToken = localStorage.getItem('adminAccessToken');
  const token = adminToken || publicAnonKey;
  
  const url = `${API_BASE_URL}${endpoint}`;
  console.log('========================================');
  console.log('Making ADMIN API call to:', url);
  console.log('Admin token exists:', !!adminToken);
  console.log('Token length:', token.length);
  console.log('Token preview:', token.substring(0, 30) + '...');
  console.log('Token starts with master_:', token.startsWith('master_'));
  console.log('========================================');
  
  // Prepare headers based on token type
  const headers: Record<string, string> = {
    ...options.headers as Record<string, string>,
  };
  
  // Only set Content-Type if body is not FormData
  // For FormData, browser needs to set Content-Type with boundary automatically
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  
  // Use custom header for master tokens to avoid Supabase JWT validation
  if (token.startsWith('master_')) {
    console.log('Using X-Admin-Token header for master token');
    headers['X-Admin-Token'] = token;
    // Still send publicAnonKey in Authorization to satisfy Supabase
    headers['Authorization'] = `Bearer ${publicAnonKey}`;
  } else {
    console.log('Using Authorization header for regular token');
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  console.log('Headers:', Object.keys(headers));
  
  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });
    
    console.log('Admin API Response status:', response.status);
    console.log('Admin API Response ok:', response.ok);
    console.log('Admin API Response headers:', Object.fromEntries(response.headers.entries()));
    
    // Try to parse response as JSON
    let data;
    try {
      const text = await response.text();
      console.log('Admin API Response text (first 500 chars):', text.substring(0, 500));
      data = text ? JSON.parse(text) : {};
    } catch (parseError) {
      console.error('Failed to parse admin response:', parseError);
      throw new Error('Invalid response from server');
    }
    
    console.log('Admin API Parsed data:', data);
    
    // Only clear auth and redirect if we get a specific "Unauthorized" error
    // Don't auto-logout on every 401, let the component handle it
    if (response.status === 401 && data.error === 'Unauthorized') {
      console.log('⚠️ Authorization failed - invalid or expired admin token');
      console.log('This might be a KV store issue or session not found');
      // Don't automatically clear and redirect - let components handle auth errors
      // This prevents unwanted logouts when there are temporary connection issues
    }
    
    if (!response.ok) {
      console.error('Admin API Error Response:', data);
      throw new Error(data.error || data.message || `Request failed with status ${response.status}`);
    }
    
    console.log('✅ Admin API call successful');
    return data;
  } catch (error) {
    console.error('Admin fetch error:', error);
    console.error('Error name:', (error as Error).name);
    console.error('Error message:', (error as Error).message);
    
    // Provide more detailed error information
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      console.error('🔥 NETWORK ERROR: This typically means:');
      console.error('  1. CORS issue (check if Edge Function allows X-Admin-Token header)');
      console.error('  2. Edge Function is not deployed or not running');
      console.error('  3. Network connectivity issue');
      console.error('  4. The endpoint does not exist');
      console.error('URL attempted:', url);
      console.error('Headers sent:', headers);
      
      throw new Error('Network error: Unable to reach the server. Please check if the Edge Function is deployed and CORS is configured correctly.');
    }
    
    throw error;
  }
}