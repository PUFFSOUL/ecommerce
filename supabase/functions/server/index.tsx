import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Initialize Supabase clients
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

const supabaseAnon = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_ANON_KEY')!
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "X-Admin-Token", "X-Customer-Token"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Initialize storage buckets on startup
async function initializeStorage() {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const productBucketName = 'make-eba3bb87-products';
    const bucketExists = buckets?.some(bucket => bucket.name === productBucketName);
    
    if (!bucketExists) {
      await supabase.storage.createBucket(productBucketName, {
        public: false,
        fileSizeLimit: 52428800, // 50MB
      });
      console.log(`Created bucket: ${productBucketName}`);
    }
  } catch (error) {
    console.error('Error initializing storage:', error);
  }
}

initializeStorage();

// Default master password (should be changed in production via env variable)
const MASTER_PASSWORD = Deno.env.get('MASTER_PASSWORD') || 'SecurePS2026!';

// Helper function to verify master password
async function verifyMasterPassword(password: string): Promise<boolean> {
  try {
    // Check if a custom master password has been set in KV store
    const storedPassword = await kv.get('system:master_password');
    
    if (storedPassword) {
      // Use the stored password if it exists
      return password === storedPassword;
    }
    
    // Fall back to default password if not set
    return password === MASTER_PASSWORD;
  } catch (error) {
    console.error('Error verifying master password:', error);
    // Fall back to default password on error
    return password === MASTER_PASSWORD;
  }
}

// Helper function to verify admin access
async function verifyAdmin(authHeader: string | null) {
  console.log('=== VERIFY ADMIN START ===');
  console.log('Auth header:', authHeader ? authHeader.substring(0, 50) + '...' : 'null');
  
  if (!authHeader) {
    console.log('❌ No auth header provided');
    return null;
  }
  
  const accessToken = authHeader.split(' ')[1];
  console.log('Extracted token:', accessToken ? accessToken.substring(0, 30) + '...' : 'null');
  console.log('Token starts with master_?', accessToken?.startsWith('master_'));
  
  // Check if it's a master session token
  if (accessToken && accessToken.startsWith('master_')) {
    const sessionKey = `master_session:${accessToken}`;
    
    try {
      // Single KV lookup without retry - retry was causing unnecessary delays
      const masterSession = await kv.get(sessionKey);
      
      if (masterSession && masterSession.role === 'master_admin') {
        return { userId: 'master', role: 'master_admin', name: 'Master Admin' };
      } else {
        console.log('❌ Master session not found or invalid role');
        return null;
      }
    } catch (kvError) {
      console.error('❌ KV lookup error for master session:', kvError);
      return null;
    }
  }
  
  // Otherwise verify as normal admin user
  console.log('Attempting Supabase auth verification...');
  try {
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error) {
      console.log('Supabase auth error:', error.message);
      return null;
    }
    
    if (!user) {
      console.log('No user found from Supabase auth');
      return null;
    }
    
    console.log('User found:', user.id);
    
    // Check if user has admin role
    const adminData = await kv.get(`admin:${user.id}`);
    console.log('Admin data found:', !!adminData);
    
    return adminData ? { userId: user.id, ...adminData } : null;
  } catch (error) {
    console.error('Exception during Supabase auth:', error);
    return null;
  }
}

// Helper function to verify admin access using custom header
async function verifyAdminToken(c: any) {
  // Check for custom X-Admin-Token header first (for master tokens)
  const customToken = c.req.header('X-Admin-Token');
  
  if (customToken && customToken.startsWith('master_')) {
    const sessionKey = `master_session:${customToken}`;
    
    try {
      // Single KV lookup without retry - retry was causing unnecessary delays
      const masterSession = await kv.get(sessionKey);
      
      if (masterSession && masterSession.role === 'master_admin') {
        return { userId: 'master', role: 'master_admin', name: 'Master Admin' };
      } else {
        console.log('❌ Master session not found:', sessionKey);
        return null;
      }
    } catch (kvError) {
      console.error('❌ KV lookup error for master session:', kvError);
      return null;
    }
  }
  
  // Fall back to Authorization header for regular Supabase auth
  const authHeader = c.req.header('Authorization');
  return await verifyAdmin(authHeader);
}

// Helper function to verify customer access
async function verifyCustomer(authHeader: string | null) {
  console.log('========================================');
  console.log('VERIFY CUSTOMER START');
  console.log('Auth header present:', !!authHeader);
  console.log('Auth header value (first 100 chars):', authHeader ? authHeader.substring(0, 100) + '...' : 'null');
  
  if (!authHeader) {
    console.log('❌ verifyCustomer: No auth header provided');
    console.log('========================================');
    return null;
  }
  
  try {
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      console.log('❌ verifyCustomer: Invalid auth header format');
      console.log('Header format:', parts.length === 1 ? 'Missing Bearer prefix' : 'Malformed header');
      console.log('========================================');
      return null;
    }
    
    const accessToken = parts[1];
    
    if (!accessToken) {
      console.log('❌ verifyCustomer: No token in auth header');
      console.log('========================================');
      return null;
    }
    
    // If the token equals the anon key, user is not authenticated
    const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
    const isAnonKey = accessToken === ANON_KEY;
    
    console.log('🔍 Token check:');
    console.log('  Received token (first 50 chars):', accessToken.substring(0, 50) + '...');
    console.log('  Received token length:', accessToken.length);
    console.log('  Is anon key?', isAnonKey);
    console.log('  Token starts with customer_?', accessToken.startsWith('customer_'));
    
    if (isAnonKey) {
      console.log('❌ verifyCustomer: Token is anon key, not authenticated');
      console.log('========================================');
      return null;
    }
    
    // Check if it's a custom customer token (our new format)
    if (accessToken.startsWith('customer_')) {
      console.log('🎫 Custom customer token detected');
      const sessionKey = `customer_session:${accessToken}`;
      
      try {
        // Single KV lookup without retry - retry was causing unnecessary delays
        const customerSession = await kv.get(sessionKey);
        
        if (customerSession && customerSession.userId) {
          console.log('✅ Customer session found, user ID:', customerSession.userId);
          console.log('========================================');
          return { userId: customerSession.userId };
        } else {
          console.log('❌ Customer session not found in KV store');
          console.log('========================================');
          return null;
        }
      } catch (kvError) {
        console.error('❌ Error looking up customer session:', kvError);
        console.log('========================================');
        return null;
      }
    }
    
    // If we get here, it's neither anon key nor custom token
    // This shouldn't happen in normal operation
    console.log('❌ Unrecognized token format');
    console.log('========================================');
    return null;
  } catch (error) {
    console.error('❌ verifyCustomer: Exception during verification:');
    console.error('Error type:', typeof error);
    console.error('Error message:', (error as Error).message);
    console.error('Error stack:', (error as Error).stack);
    console.log('========================================');
    return null;
  }
}

// Helper function to verify customer access using custom header
async function verifyCustomerToken(c: any) {
  // Check for custom X-Customer-Token header first (for custom tokens)
  const customToken = c.req.header('X-Customer-Token');
  
  if (customToken && customToken.startsWith('customer_')) {
    const sessionKey = `customer_session:${customToken}`;
    
    try {
      // Single KV lookup without retry - retry was causing unnecessary delays
      const customerSession = await kv.get(sessionKey);
      
      if (customerSession && customerSession.userId) {
        return { userId: customerSession.userId };
      } else {
        console.log('❌ Customer session not found:', sessionKey);
        return null;
      }
    } catch (kvError) {
      console.error('❌ KV lookup error for customer session:', kvError);
      return null;
    }
  }
  
  // Fall back to Authorization header for regular Supabase auth
  const authHeader = c.req.header('Authorization');
  return await verifyCustomer(authHeader);
}

// Health check endpoint
app.get("/make-server-eba3bb87/health", (c) => {
  return c.json({ status: "ok" });
});

// Test KV store endpoint
app.get("/make-server-eba3bb87/test-kv", async (c) => {
  try {
    // Test write
    await kv.set('test:hello', { message: 'world', timestamp: new Date().toISOString() });
    
    // Test read
    const result = await kv.get('test:hello');
    
    // Test delete
    await kv.del('test:hello');
    
    return c.json({ 
      status: 'ok', 
      kvWorking: true,
      testResult: result
    });
  } catch (error) {
    return c.json({ 
      status: 'error', 
      kvWorking: false,
      error: String(error)
    }, 500);
  }
});

// Debug endpoint to check if a master session exists
app.post("/make-server-eba3bb87/debug/check-session", async (c) => {
  try {
    const { token } = await c.req.json();
    const sessionKey = `master_session:${token}`;
    const session = await kv.get(sessionKey);
    
    // Also get all master sessions
    const allSessions = await kv.getByPrefix('master_session:');
    
    return c.json({
      token: token.substring(0, 30) + '...',
      sessionKey,
      sessionExists: !!session,
      sessionData: session,
      allMasterSessionsCount: allSessions.length,
      allMasterSessions: allSessions
    });
  } catch (error) {
    return c.json({ error: String(error) }, 500);
  }
});

// ========== ADMIN AUTHENTICATION ==========

// Master password login (no email required)
app.post("/make-server-eba3bb87/admin/master-login", async (c) => {
  try {
    const body = await c.req.json();
    console.log('Master login attempt - received body:', body);
    const { masterPassword } = body;
    
    console.log('Comparing password with master:', masterPassword === MASTER_PASSWORD);
    console.log('Master password from env:', MASTER_PASSWORD);
    
    // Verify master password
    if (!await verifyMasterPassword(masterPassword)) {
      console.log('Master password verification failed');
      return c.json({ error: 'Invalid master password' }, 403);
    }
    
    console.log('Master password verified successfully');
    
    // Create a master admin session token
    const masterAdminToken = `master_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('Creating master session token:', masterAdminToken);
    
    // Store master admin session
    await kv.set(`master_session:${masterAdminToken}`, {
      role: 'master_admin',
      loginTime: new Date().toISOString()
    });
    
    // Verify the session was stored successfully
    const verifySession = await kv.get(`master_session:${masterAdminToken}`);
    console.log('Session verification after storage:', !!verifySession);
    console.log('Session data:', verifySession);
    
    if (!verifySession) {
      console.error('CRITICAL: Session was not stored successfully!');
      return c.json({ error: 'Failed to create session' }, 500);
    }
    
    console.log('Master session created successfully:', masterAdminToken);
    
    return c.json({
      success: true,
      accessToken: masterAdminToken,
      user: { 
        id: 'master', 
        email: 'master@puffsoul.com', 
        name: 'Master Admin',
        role: 'master_admin' 
      }
    });
  } catch (error) {
    console.error('Master login error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Admin signup
app.post("/make-server-eba3bb87/admin/signup", async (c) => {
  try {
    const { email, password, name, masterPassword } = await c.req.json();
    
    // Verify master password
    if (!await verifyMasterPassword(masterPassword)) {
      return c.json({ error: 'Invalid master password' }, 403);
    }
    
    // Create user
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: 'admin' },
      email_confirm: true // Auto-confirm since no email server configured
    });
    
    if (error) {
      return c.json({ error: error.message }, 400);
    }
    
    // Store admin data
    await kv.set(`admin:${data.user.id}`, {
      email,
      name,
      role: 'admin',
      createdAt: new Date().toISOString()
    });
    
    return c.json({ success: true, userId: data.user.id });
  } catch (error) {
    console.error('Admin signup error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Admin signin
app.post("/make-server-eba3bb87/admin/signin", async (c) => {
  try {
    const { email, password } = await c.req.json();
    
    const { data, error } = await supabaseAnon.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      return c.json({ error: error.message }, 401);
    }
    
    // Verify admin role
    const adminData = await kv.get(`admin:${data.user.id}`);
    if (!adminData) {
      return c.json({ error: 'Not an admin user' }, 403);
    }
    
    return c.json({
      success: true,
      accessToken: data.session.access_token,
      user: { id: data.user.id, email: data.user.email, ...adminData }
    });
  } catch (error) {
    console.error('Admin signin error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== CUSTOMER AUTHENTICATION ==========

// Customer signup
app.post("/make-server-eba3bb87/customer/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    console.log('========================================');
    console.log('CUSTOMER SIGNUP ATTEMPT');
    console.log('Email:', email);
    console.log('Name:', name);
    console.log('Password length:', password?.length);
    console.log('Timestamp:', new Date().toISOString());
    console.log('========================================');
    
    // Add timeout to prevent hanging
    const signupPromise = supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: 'customer' },
      email_confirm: true
    });
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Signup timeout - Supabase took too long to respond')), 15000);
    });
    
    const { data, error } = await Promise.race([signupPromise, timeoutPromise]) as any;
    
    if (error) {
      // Handle specific error cases
      if (error.code === 'email_exists' || error.message?.includes('already been registered')) {
        console.log('ℹ️ Signup attempt with existing email:', email);
        return c.json({ 
          error: 'An account with this email already exists. Please sign in instead.',
          code: 'email_exists'
        }, 409);
      }
      
      if (error.code === 'weak_password') {
        console.log('ℹ️ Weak password provided during signup');
        return c.json({ 
          error: 'Password is too weak. Please use a stronger password.',
          code: 'weak_password'
        }, 400);
      }
      
      // Generic error - log details only for unexpected errors
      console.error('❌ Unexpected signup error:', error.message);
      console.error('Error code:', error.code);
      return c.json({ 
        error: error.message || 'Failed to create account. Please try again.',
        code: error.code || 'unknown_error'
      }, 400);
    }
    
    if (!data?.user?.id) {
      console.error('❌ No user ID in Supabase response');
      console.error('Response data:', JSON.stringify(data, null, 2));
      return c.json({ error: 'Failed to create user - no user ID returned' }, 500);
    }
    
    console.log('✅ User created in Supabase auth');
    console.log('User ID:', data.user.id);
    console.log('User email:', data.user.email);
    
    // Initialize customer data
    const customerData = {
      email,
      name,
      loyaltyPoints: 0,
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`customer:${data.user.id}`, customerData);
    console.log('✅ Customer data saved to KV store');
    
    // Verify it was saved
    const verification = await kv.get(`customer:${data.user.id}`);
    console.log('Verification - data exists in KV:', !!verification);
    
    console.log('========================================');
    console.log('SIGNUP SUCCESSFUL');
    console.log('User ID:', data.user.id);
    console.log('========================================');
    
    return c.json({ success: true, userId: data.user.id });
  } catch (error) {
    console.error('========================================');
    console.error('❌ CUSTOMER SIGNUP ERROR');
    console.error('Error type:', typeof error);
    console.error('Error:', error);
    console.error('Error message:', (error as Error).message);
    console.error('Error stack:', (error as Error).stack);
    console.error('========================================');
    
    // Return a more specific error message
    const errorMessage = (error as Error).message || 'Unknown error during signup';
    return c.json({ error: errorMessage }, 500);
  }
});

// Customer signin
app.post("/make-server-eba3bb87/customer/signin", async (c) => {
  try {
    const { email, password } = await c.req.json();
    
    console.log('========================================');
    console.log('CUSTOMER SIGNIN ATTEMPT');
    console.log('Email:', email);
    console.log('Timestamp:', new Date().toISOString());
    console.log('========================================');
    
    // Add timeout to prevent hanging
    const signInPromise = supabaseAnon.auth.signInWithPassword({
      email,
      password,
    });
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Authentication timeout - Supabase took too long to respond')), 15000);
    });
    
    const { data, error } = await Promise.race([signInPromise, timeoutPromise]) as any;
    
    if (error) {
      // Don't log full error details for invalid credentials (expected error)
      if (error.code === 'invalid_credentials' || error.message?.includes('Invalid login credentials')) {
        console.log('ℹ️ Login attempt with invalid credentials for:', email);
        return c.json({ error: error.message }, 401);
      }
      
      console.error('❌ Supabase auth error:', error.message);
      console.error('Error details:', JSON.stringify(error, null, 2));
      return c.json({ error: error.message }, 401);
    }
    
    if (!data?.session?.access_token) {
      console.error('❌ No session or access token in Supabase response');
      console.error('Response data:', JSON.stringify(data, null, 2));
      return c.json({ error: 'Failed to create session - no access token returned' }, 500);
    }
    
    if (!data?.user?.id) {
      console.error('❌ No user ID in Supabase response');
      console.error('Response data:', JSON.stringify(data, null, 2));
      return c.json({ error: 'Failed to create session - no user ID returned' }, 500);
    }
    
    console.log('✅ User authenticated:', data.user.id);
    console.log('Access token received (first 50 chars):', data.session.access_token.substring(0, 50) + '...');
    console.log('Access token length:', data.session.access_token.length);
    console.log('Refresh token received:', !!data.session.refresh_token);
    if (data.session.refresh_token) {
      console.log('Refresh token (first 50 chars):', data.session.refresh_token.substring(0, 50) + '...');
    }
    console.log('🔓 Session will persist indefinitely - no expiration validation');
    
    // CREATE CUSTOM SESSION TOKEN (not a JWT) to avoid Supabase Edge Function JWT validation
    // Supabase Edge Functions automatically validate JWTs and reject expired ones
    // By using a custom token format, we bypass this validation entirely
    const customToken = `customer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const sessionKey = `customer_session:${customToken}`;
    
    console.log('🎫 Creating custom session token (not JWT):', customToken);
    console.log('📦 Session key:', sessionKey);
    
    // Get customer data from KV store
    const customerData = await kv.get(`customer:${data.user.id}`);
    
    // If customer data doesn't exist, create it (this can happen if the KV store was cleared)
    if (!customerData) {
      console.log('⚠️ Customer data not found in KV, creating...');
      const newCustomerData = {
        email: data.user.email,
        name: data.user.user_metadata?.name || email.split('@')[0],
        loyaltyPoints: 0,
        createdAt: new Date().toISOString()
      };
      await kv.set(`customer:${data.user.id}`, newCustomerData);
      
      // Store custom session in KV
      await kv.set(sessionKey, {
        userId: data.user.id,
        email: data.user.email,
        createdAt: new Date().toISOString(),
      });
      
      console.log('========================================');
      console.log('SIGNIN SUCCESSFUL (new customer data)');
      console.log('Returning custom token (not JWT):', customToken);
      console.log('User data:', { id: data.user.id, email: data.user.email, ...newCustomerData });
      console.log('========================================');
      
      return c.json({
        success: true,
        accessToken: customToken, // Return custom token instead of JWT
        refreshToken: null, // No refresh token needed
        user: { id: data.user.id, email: data.user.email, ...newCustomerData }
      });
    }
    
    // Store custom session in KV
    await kv.set(sessionKey, {
      userId: data.user.id,
      email: data.user.email,
      createdAt: new Date().toISOString(),
    });
    
    // Update last login timestamp in customer data
    const updatedCustomerData = {
      ...customerData,
      lastLogin: new Date().toISOString()
    };
    await kv.set(`customer:${data.user.id}`, updatedCustomerData);
    
    console.log('========================================');
    console.log('SIGNIN SUCCESSFUL');
    console.log('Returning custom token (not JWT):', customToken);
    console.log('User data:', { id: data.user.id, email: data.user.email, ...updatedCustomerData });
    console.log('========================================');
    
    return c.json({
      success: true,
      accessToken: customToken, // Return custom token instead of JWT
      refreshToken: null, // No refresh token needed
      user: { id: data.user.id, email: data.user.email, ...updatedCustomerData }
    });
  } catch (error) {
    console.error('========================================');
    console.error('❌ CUSTOMER SIGNIN ERROR');
    console.error('Error type:', typeof error);
    console.error('Error:', error);
    console.error('Error message:', (error as Error).message);
    console.error('Error stack:', (error as Error).stack);
    console.error('========================================');
    
    // Return a more specific error message
    const errorMessage = (error as Error).message || 'Unknown error during signin';
    return c.json({ error: errorMessage }, 500);
  }
});

// Validate customer session token
app.post("/make-server-eba3bb87/customer/validate-session", async (c) => {
  try {
    const customToken = c.req.header('X-Customer-Token');
    
    if (!customToken) {
      console.log('⚠️ Session validation failed - No token provided');
      return c.json({ valid: false, error: 'No token provided' }, 401);
    }
    
    console.log('🔍 Validating session token:', customToken);
    
    // Look up session in KV store
    const sessionKey = `customer_session:${customToken}`;
    const session = await kv.get(sessionKey);
    
    if (!session) {
      console.log('❌ Session validation failed - Session not found in KV store');
      return c.json({ valid: false, error: 'Invalid or expired session' }, 401);
    }
    
    console.log('✅ Session found:', session);
    
    // Get fresh customer data
    const customerData = await kv.get(`customer:${session.userId}`);
    
    if (!customerData) {
      console.log('❌ Session validation failed - Customer data not found');
      return c.json({ valid: false, error: 'Customer not found' }, 401);
    }
    
    console.log('✅ Session is valid for user:', session.userId);
    
    return c.json({
      valid: true,
      user: { id: session.userId, email: session.email, ...customerData }
    });
  } catch (error) {
    console.error('❌ Error validating session:', error);
    return c.json({ valid: false, error: 'Validation error' }, 500);
  }
});

// Get customer profile
app.get("/make-server-eba3bb87/customer/profile", async (c) => {
  const customer = await verifyCustomerToken(c);
  if (!customer) return c.json({ error: 'Unauthorized' }, 401);
  
  const customerData = await kv.get(`customer:${customer.userId}`);
  return c.json(customerData);
});

// ========== PRODUCTS ==========

// Get all products
app.get("/make-server-eba3bb87/products", async (c) => {
  try {
    console.log('📦 [GET /products] Public endpoint accessed - fetching all products');
    const products = await kv.getByPrefix('product:');
    console.log(`📦 [GET /products] Found ${products.length} total products in database`);
    
    // Migrate any products with "Accessories" category to "Gifts and Cards"
    let migrationsMade = false;
    for (const product of products) {
      if (product.category === 'Accessories') {
        product.category = 'Gifts and Cards';
        await kv.set(`product:${product.id}`, product);
        migrationsMade = true;
      }
    }
    
    if (migrationsMade) {
      console.log('Migrated products from "Accessories" to "Gifts and Cards"');
    }
    
    // Log product summary
    const activeProducts = products.filter((p: any) => p.status !== 'archived');
    const archivedProducts = products.filter((p: any) => p.status === 'archived');
    console.log(`📦 [GET /products] Active products: ${activeProducts.length}, Archived: ${archivedProducts.length}`);
    console.log(`✅ [GET /products] Returning all products (including archived) - filtering happens on frontend`);
    
    return c.json(products);
  } catch (error) {
    console.error('❌ [GET /products] Error fetching products:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get single product
app.get("/make-server-eba3bb87/products/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const product = await kv.get(`product:${id}`);
    if (!product) return c.json({ error: 'Product not found' }, 404);
    return c.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Create product (admin only)
app.post("/make-server-eba3bb87/products", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const productData = await c.req.json();
    const id = `prod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const sku = `SKU-${Date.now().toString().substr(-8)}`;
    
    const product = {
      id,
      sku,
      ...productData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await kv.set(`product:${id}`, product);
    
    // Create initial inventory record
    await kv.set(`inventory:${id}`, {
      productId: id,
      stockIn: productData.stock || 0,
      stockOut: 0,
      remaining: productData.stock || 0,
      history: [{
        date: new Date().toISOString(),
        type: 'initial',
        quantity: productData.stock || 0,
        note: 'Initial stock'
      }]
    });
    
    return c.json({ success: true, product });
  } catch (error) {
    console.error('Create product error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Update product (admin only)
app.put("/make-server-eba3bb87/products/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const updates = await c.req.json();
    const existing = await kv.get(`product:${id}`);
    
    if (!existing) return c.json({ error: 'Product not found' }, 404);
    
    const updated = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString()
    };
    
    await kv.set(`product:${id}`, updated);
    return c.json({ success: true, product: updated });
  } catch (error) {
    console.error('Update product error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Delete product (admin only, requires master password)
app.delete("/make-server-eba3bb87/products/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const { masterPassword } = await c.req.json();
    
    if (!await verifyMasterPassword(masterPassword)) {
      return c.json({ error: 'Invalid master password' }, 403);
    }
    
    await kv.del(`product:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.error('Delete product error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Upload product media
app.post("/make-server-eba3bb87/products/upload", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) return c.json({ error: 'No file provided' }, 400);
    
    const fileName = `${Date.now()}_${file.name}`;
    const fileBuffer = await file.arrayBuffer();
    
    const { data, error } = await supabase.storage
      .from('make-eba3bb87-products')
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        upsert: false
      });
    
    if (error) throw error;
    
    // Get signed URL
    const { data: signedUrlData } = await supabase.storage
      .from('make-eba3bb87-products')
      .createSignedUrl(fileName, 31536000); // 1 year
    
    return c.json({ 
      success: true, 
      url: signedUrlData?.signedUrl,
      path: data.path 
    });
  } catch (error) {
    console.error('Upload error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== ORDERS ==========

// Create order
app.post("/make-server-eba3bb87/orders", async (c) => {
  try {
    const orderData = await c.req.json();
    const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Verify customer if logged in
    let customerId = null;
    const customer = await verifyCustomerToken(c);
    if (customer) {
      customerId = customer.userId;
    }
    
    const order = {
      id: orderId,
      customerId,
      items: orderData.items,
      total: orderData.total,
      shippingFee: orderData.shippingFee || 500, // Default to 500 if not provided
      status: 'paid',
      paymentMethod: orderData.paymentMethod,
      shippingAddress: orderData.shippingAddress,
      createdAt: new Date().toISOString(),
      statusHistory: [{
        status: 'paid',
        date: new Date().toISOString()
      }]
    };
    
    await kv.set(`order:${orderId}`, order);
    
    // Update inventory for each item
    for (const item of orderData.items) {
      const inventory = await kv.get(`inventory:${item.productId}`);
      if (inventory) {
        inventory.stockOut += item.quantity;
        inventory.remaining = inventory.stockIn - inventory.stockOut;
        inventory.history.push({
          date: new Date().toISOString(),
          type: 'sale',
          quantity: item.quantity,
          orderId,
          channel: 'website'
        });
        await kv.set(`inventory:${item.productId}`, inventory);
        
        // Also update the product's stock field
        const product = await kv.get(`product:${item.productId}`);
        if (product) {
          product.stock = inventory.remaining;
          await kv.set(`product:${item.productId}`, product);
        }
      }
    }
    
    // Award loyalty points if customer is logged in
    if (customerId) {
      const customerData = await kv.get(`customer:${customerId}`);
      if (customerData) {
        // 1000 KSH = 10 points
        const pointsEarned = Math.floor(orderData.total / 100);
        customerData.loyaltyPoints = (customerData.loyaltyPoints || 0) + pointsEarned;
        await kv.set(`customer:${customerId}`, customerData);
      }
    }
    
    return c.json({ success: true, orderId, order });
  } catch (error) {
    console.error('Create order error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get customer orders
app.get("/make-server-eba3bb87/orders/my", async (c) => {
  const customer = await verifyCustomerToken(c);
  if (!customer) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const allOrders = await kv.getByPrefix('order:');
    const customerOrders = allOrders.filter((order: any) => order.customerId === customer.userId);
    return c.json(customerOrders);
  } catch (error) {
    console.error('Get customer orders error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get all orders (admin only)
app.get("/make-server-eba3bb87/orders", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const orders = await kv.getByPrefix('order:');
    return c.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Update order status (admin only)
app.put("/make-server-eba3bb87/orders/:id/status", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const { status } = await c.req.json();
    const order = await kv.get(`order:${id}`);
    
    if (!order) return c.json({ error: 'Order not found' }, 404);
    
    order.status = status;
    order.statusHistory.push({
      status,
      date: new Date().toISOString()
    });
    
    await kv.set(`order:${id}`, order);
    return c.json({ success: true, order });
  } catch (error) {
    console.error('Update order status error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== INVENTORY ==========

// Get all inventory
app.get("/make-server-eba3bb87/inventory", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const inventory = await kv.getByPrefix('inventory:');
    return c.json(inventory);
  } catch (error) {
    console.error('Get inventory error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Record external sale
app.post("/make-server-eba3bb87/inventory/external-sale", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const { productId, quantity, sellingPrice, costPrice } = await c.req.json();
    const inventory = await kv.get(`inventory:${productId}`);
    
    if (!inventory) return c.json({ error: 'Product not found' }, 404);
    
    inventory.stockOut += quantity;
    inventory.remaining = inventory.stockIn - inventory.stockOut;
    inventory.history.push({
      date: new Date().toISOString(),
      type: 'external_sale',
      quantity,
      sellingPrice,
      costPrice,
      channel: 'external'
    });
    
    await kv.set(`inventory:${productId}`, inventory);
    
    // Also update the product's stock field
    const product = await kv.get(`product:${productId}`);
    if (product) {
      product.stock = inventory.remaining;
      await kv.set(`product:${productId}`, product);
    }
    
    // Record revenue
    const revenue = {
      date: new Date().toISOString(),
      productId,
      quantity,
      revenue: sellingPrice * quantity,
      cost: costPrice * quantity,
      profit: (sellingPrice - costPrice) * quantity,
      channel: 'external'
    };
    
    const revenueId = `revenue:${Date.now()}`;
    await kv.set(revenueId, revenue);
    
    return c.json({ success: true });
  } catch (error) {
    console.error('Record external sale error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Add stock
app.post("/make-server-eba3bb87/inventory/add-stock", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const { productId, quantity, note } = await c.req.json();
    const inventory = await kv.get(`inventory:${productId}`);
    
    if (!inventory) return c.json({ error: 'Product not found' }, 404);
    
    inventory.stockIn += quantity;
    inventory.remaining = inventory.stockIn - inventory.stockOut;
    inventory.history.push({
      date: new Date().toISOString(),
      type: 'stock_in',
      quantity,
      note
    });
    
    await kv.set(`inventory:${productId}`, inventory);
    
    // Also update the product's stock field so it displays correctly on the frontend
    const product = await kv.get(`product:${productId}`);
    if (product) {
      product.stock = inventory.remaining;
      await kv.set(`product:${productId}`, product);
    }
    
    return c.json({ success: true, inventory });
  } catch (error) {
    console.error('Add stock error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Edit stock in
app.post("/make-server-eba3bb87/inventory/edit-stock/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const productId = c.req.param('id');
    const { newStockIn, note } = await c.req.json();
    const inventory = await kv.get(`inventory:${productId}`);
    
    if (!inventory) return c.json({ error: 'Product not found' }, 404);
    
    const oldStockIn = inventory.stockIn;
    inventory.stockIn = newStockIn;
    inventory.remaining = inventory.stockIn - inventory.stockOut;
    inventory.history.push({
      date: new Date().toISOString(),
      type: 'stock_edit',
      oldValue: oldStockIn,
      newValue: newStockIn,
      note
    });
    
    await kv.set(`inventory:${productId}`, inventory);
    
    // Also update the product's stock field so it displays correctly on the frontend
    const product = await kv.get(`product:${productId}`);
    if (product) {
      product.stock = inventory.remaining;
      await kv.set(`product:${productId}`, product);
    }
    
    return c.json({ success: true, inventory });
  } catch (error) {
    console.error('Edit stock error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Reset inventory and orders
app.post("/make-server-eba3bb87/inventory/reset", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const { masterPassword } = await c.req.json();
    
    // Verify master password
    if (!await verifyMasterPassword(masterPassword)) {
      return c.json({ error: 'Invalid master password' }, 401);
    }
    
    // Get all products to reset their inventory
    const products = await kv.getByPrefix('product:');
    
    // Reset inventory for each product
    for (const product of products) {
      await kv.set(`inventory:${product.id}`, {
        productId: product.id,
        stockIn: 0,
        stockOut: 0,
        remaining: 0,
        history: []
      });
      
      // Update product stock to 0
      product.stock = 0;
      await kv.set(`product:${product.id}`, product);
    }
    
    // Delete all orders
    const orders = await kv.getByPrefix('order:');
    for (const order of orders) {
      await kv.del(`order:${order.id}`);
    }
    
    // Delete all revenue records (external sales)
    const revenues = await kv.getByPrefix('revenue:');
    for (const revenue of revenues) {
      await kv.del(`revenue:${revenue.id}`);
    }
    
    return c.json({ 
      success: true, 
      message: 'Inventory and sales data reset successfully',
      productsReset: products.length,
      ordersDeleted: orders.length,
      revenuesDeleted: revenues.length
    });
  } catch (error) {
    console.error('Reset inventory error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== ANALYTICS ==========

// Get analytics dashboard data
app.get("/make-server-eba3bb87/analytics/dashboard", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const orders = await kv.getByPrefix('order:');
    const products = await kv.getByPrefix('product:');
    const inventory = await kv.getByPrefix('inventory:');
    const revenues = await kv.getByPrefix('revenue:');
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Calculate metrics
    let totalRevenue = 0;
    let monthlyRevenue = 0;
    let totalSales = orders.length;
    let monthlySales = 0;
    
    orders.forEach((order: any) => {
      totalRevenue += order.total;
      const orderDate = new Date(order.createdAt);
      if (orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear) {
        monthlyRevenue += order.total;
        monthlySales++;
      }
    });
    
    // Add external sales revenue
    revenues.forEach((rev: any) => {
      totalRevenue += rev.revenue;
      const revDate = new Date(rev.date);
      if (revDate.getMonth() === currentMonth && revDate.getFullYear() === currentYear) {
        monthlyRevenue += rev.revenue;
      }
    });
    
    // Low stock alerts
    const lowStockProducts = inventory.filter((inv: any) => inv.remaining < 10);
    
    return c.json({
      totalRevenue,
      monthlyRevenue,
      totalSales,
      monthlySales,
      totalProducts: products.length,
      lowStockCount: lowStockProducts.length,
      lowStockProducts
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== FAVORITES ==========

// Add to favorites
app.post("/make-server-eba3bb87/favorites", async (c) => {
  console.log('POST /favorites - START');
  
  try {
    // Add timeout protection
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Add favorite timeout')), 10000);
    });
    
    const operationPromise = (async () => {
      const customer = await verifyCustomerToken(c);
      if (!customer) {
        console.log('❌ Unauthorized - no customer token');
        return c.json({ error: 'Unauthorized' }, 401);
      }
      
      const { productId } = await c.req.json();
      console.log('Adding product to favorites:', productId, 'for user:', customer.userId);
      
      const favKey = `favorites:${customer.userId}`;
      let favorites = await kv.get(favKey) || [];
      
      if (!favorites.includes(productId)) {
        favorites.push(productId);
        await kv.set(favKey, favorites);
        console.log('✅ Product added to favorites');
      } else {
        console.log('ℹ️ Product already in favorites');
      }
      
      return c.json({ success: true, favorites });
    })();
    
    return await Promise.race([operationPromise, timeoutPromise]) as any;
  } catch (error) {
    console.error('❌ Add favorite error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Remove from favorites
app.delete("/make-server-eba3bb87/favorites/:productId", async (c) => {
  console.log('DELETE /favorites/:productId - START');
  
  try {
    // Add timeout protection
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Remove favorite timeout')), 10000);
    });
    
    const operationPromise = (async () => {
      const customer = await verifyCustomerToken(c);
      if (!customer) {
        console.log('❌ Unauthorized - no customer token');
        return c.json({ error: 'Unauthorized' }, 401);
      }
      
      const productId = c.req.param('productId');
      console.log('Removing product from favorites:', productId, 'for user:', customer.userId);
      
      const favKey = `favorites:${customer.userId}`;
      let favorites = await kv.get(favKey) || [];
      
      const originalLength = favorites.length;
      favorites = favorites.filter((id: string) => id !== productId);
      await kv.set(favKey, favorites);
      
      if (favorites.length < originalLength) {
        console.log('✅ Product removed from favorites');
      } else {
        console.log('ℹ️ Product was not in favorites');
      }
      
      return c.json({ success: true, favorites });
    })();
    
    return await Promise.race([operationPromise, timeoutPromise]) as any;
  } catch (error) {
    console.error('❌ Remove favorite error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get favorites
app.get("/make-server-eba3bb87/favorites", async (c) => {
  console.log('========================================');
  console.log('GET /favorites - START');
  console.log('Timestamp:', new Date().toISOString());
  
  try {
    // Add overall timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Favorites endpoint timeout')), 10000); // 10 second timeout
    });
    
    const operationPromise = (async () => {
      console.log('🔐 Verifying customer token...');
      const startVerify = Date.now();
      const customer = await verifyCustomerToken(c);
      const verifyDuration = Date.now() - startVerify;
      console.log(`✅ Token verification completed in ${verifyDuration}ms`);
      
      if (!customer) {
        console.log('❌ Customer verification failed');
        console.log('========================================');
        return c.json({ error: 'Unauthorized' }, 401);
      }
      
      console.log('✅ Customer verified:', customer.userId);
      
      const favKey = `favorites:${customer.userId}`;
      console.log('🔍 Looking up favorites with key:', favKey);
      const startFavLookup = Date.now();
      const favoriteIds = await kv.get(favKey) || [];
      const favLookupDuration = Date.now() - startFavLookup;
      console.log(`📦 Favorites lookup completed in ${favLookupDuration}ms`);
      console.log('Favorite IDs count:', Array.isArray(favoriteIds) ? favoriteIds.length : 0);
      console.log('Favorite IDs:', favoriteIds);
      
      // Handle empty favorites
      if (!Array.isArray(favoriteIds) || favoriteIds.length === 0) {
        console.log('✅ No favorites found, returning empty array');
        console.log('========================================');
        return c.json([]);
      }
      
      // Get products in batches to prevent timeout
      console.log('🔍 Fetching product details...');
      const startProductLookup = Date.now();
      const productKeys = favoriteIds.map((id: string) => `product:${id}`);
      console.log('Product keys to fetch:', productKeys);
      
      const products = await kv.mget(productKeys);
      const productLookupDuration = Date.now() - startProductLookup;
      console.log(`📦 Products lookup completed in ${productLookupDuration}ms`);
      console.log('Products found:', products.length);
      
      // Filter out null/undefined products
      const validProducts = products.filter(Boolean);
      console.log('Valid products after filtering:', validProducts.length);
      
      console.log('✅ GET /favorites - SUCCESS');
      console.log('========================================');
      return c.json(validProducts);
    })();
    
    // Race between operation and timeout
    return await Promise.race([operationPromise, timeoutPromise]) as any;
  } catch (error) {
    console.error('========================================');
    console.error('❌ GET /favorites - ERROR');
    console.error('Error type:', typeof error);
    console.error('Error message:', (error as Error).message);
    console.error('Error stack:', (error as Error).stack);
    console.error('========================================');
    return c.json({ error: String(error) }, 500);
  }
});

// ========== SETTINGS ==========

// Update master password
app.post("/make-server-eba3bb87/settings/master-password", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const { currentPassword, newPassword } = await c.req.json();
    
    if (!await verifyMasterPassword(currentPassword)) {
      return c.json({ error: 'Invalid current master password' }, 403);
    }
    
    await kv.set('system:master_password', newPassword);
    return c.json({ success: true });
  } catch (error) {
    console.error('Update master password error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== MEDIA UPLOAD ENDPOINTS ==========

// Upload image/video from local file (alias for admin-upload-media)
app.post("/make-server-eba3bb87/media/upload", async (c) => {
  try {
    const admin = await verifyAdminToken(c);
    if (!admin) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (!allowedTypes.includes(file.type)) {
      return c.json({ error: 'Invalid file type. Only images and videos allowed.' }, 400);
    }

    // Validate file size (50MB max)
    if (file.size > 52428800) {
      return c.json({ error: 'File too large. Maximum size is 50MB.' }, 400);
    }

    const bucketName = 'make-eba3bb87-products';
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
    const filePath = `media/${fileName}`;

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, arrayBuffer, {
        contentType: file.type,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return c.json({ error: uploadError.message }, 500);
    }

    // Get signed URL (valid for 1 year)
    const { data: signedUrlData } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(filePath, 31536000); // 1 year in seconds

    return c.json({
      success: true,
      url: signedUrlData?.signedUrl,
      path: filePath,
      fileName: fileName,
      fileType: file.type,
      fileSize: file.size
    });
  } catch (error) {
    console.error('Media upload error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Upload image/video from local file
app.post("/make-server-eba3bb87/admin/upload-media", async (c) => {
  try {
    const admin = await verifyAdminToken(c);
    if (!admin) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (!allowedTypes.includes(file.type)) {
      return c.json({ error: 'Invalid file type. Only images and videos allowed.' }, 400);
    }

    // Validate file size (50MB max)
    if (file.size > 52428800) {
      return c.json({ error: 'File too large. Maximum size is 50MB.' }, 400);
    }

    const bucketName = 'make-eba3bb87-products';
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
    const filePath = `media/${fileName}`;

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, arrayBuffer, {
        contentType: file.type,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return c.json({ error: uploadError.message }, 500);
    }

    // Get signed URL (valid for 1 year)
    const { data: signedUrlData } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(filePath, 31536000); // 1 year in seconds

    return c.json({
      success: true,
      url: signedUrlData?.signedUrl,
      path: filePath,
      fileName: fileName,
      fileType: file.type,
      fileSize: file.size
    });
  } catch (error) {
    console.error('Media upload error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Upload image/video from URL
app.post("/make-server-eba3bb87/admin/upload-media-url", async (c) => {
  try {
    const admin = await verifyAdminToken(c);
    if (!admin) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const body = await c.req.json();
    console.log('Media URL upload - Request body:', body);
    
    const { url } = body;
    
    if (!url) {
      return c.json({ error: 'No URL provided' }, 400);
    }
    
    // Validate that url is actually a URL
    if (typeof url !== 'string' || (!url.startsWith('http://') && !url.startsWith('https://'))) {
      console.error('Invalid URL format:', url);
      return c.json({ error: 'Invalid URL format. URL must start with http:// or https://' }, 400);
    }

    console.log('Fetching media from URL:', url);
    
    // Fetch the image/video from URL
    const response = await fetch(url);
    if (!response.ok) {
      return c.json({ error: 'Failed to fetch media from URL' }, 400);
    }

    const contentType = response.headers.get('content-type') || '';
    
    // Validate content type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (!allowedTypes.some(type => contentType.includes(type))) {
      return c.json({ error: 'Invalid file type. Only images and videos allowed.' }, 400);
    }

    const arrayBuffer = await response.arrayBuffer();
    
    // Validate file size (50MB max)
    if (arrayBuffer.byteLength > 52428800) {
      return c.json({ error: 'File too large. Maximum size is 50MB.' }, 400);
    }

    const bucketName = 'make-eba3bb87-products';
    
    // Determine file extension from content type
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/webm': 'webm'
    };
    const fileExt = extMap[contentType] || 'jpg';
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
    const filePath = `media/${fileName}`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, arrayBuffer, {
        contentType: contentType,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return c.json({ error: uploadError.message }, 500);
    }

    // Get signed URL (valid for 1 year)
    const { data: signedUrlData } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(filePath, 31536000);

    return c.json({
      success: true,
      url: signedUrlData?.signedUrl,
      path: filePath,
      fileName: fileName,
      fileType: contentType,
      fileSize: arrayBuffer.byteLength
    });
  } catch (error: any) {
    console.error('Media URL upload error:', error);
    console.error('Error name:', error?.name);
    console.error('Error message:', error?.message);
    console.error('Error stack:', error?.stack);
    
    // Provide a more user-friendly error message
    let errorMessage = 'Failed to upload media from URL';
    if (error?.message?.includes('Invalid URL')) {
      errorMessage = 'Invalid URL provided. Please enter a valid image or video URL.';
    } else if (error?.message) {
      errorMessage = error.message;
    }
    
    return c.json({ error: errorMessage }, 500);
  }
});

// List all uploaded media
app.get("/make-server-eba3bb87/admin/media", async (c) => {
  try {
    const admin = await verifyAdminToken(c);
    if (!admin) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const bucketName = 'make-eba3bb87-products';
    
    const { data: files, error } = await supabase.storage
      .from(bucketName)
      .list('media', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' }
      });

    if (error) {
      console.error('List media error:', error);
      return c.json({ error: error.message }, 500);
    }

    // Get signed URLs for all files
    const filesWithUrls = await Promise.all(
      (files || []).map(async (file) => {
        const filePath = `media/${file.name}`;
        const { data: signedUrlData } = await supabase.storage
          .from(bucketName)
          .createSignedUrl(filePath, 31536000);
        
        return {
          name: file.name,
          path: filePath,
          url: signedUrlData?.signedUrl,
          size: file.metadata?.size,
          createdAt: file.created_at
        };
      })
    );

    return c.json({ success: true, files: filesWithUrls });
  } catch (error) {
    console.error('List media error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Delete media file
app.delete("/make-server-eba3bb87/admin/media/:path", async (c) => {
  try {
    const admin = await verifyAdminToken(c);
    if (!admin) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const path = c.req.param('path');
    const bucketName = 'make-eba3bb87-products';

    const { error } = await supabase.storage
      .from(bucketName)
      .remove([path]);

    if (error) {
      console.error('Delete media error:', error);
      return c.json({ error: error.message }, 500);
    }

    return c.json({ success: true, message: 'Media deleted successfully' });
  } catch (error) {
    console.error('Delete media error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== BLOGS MANAGEMENT ==========

// Get all blogs (public)
app.get("/make-server-eba3bb87/blogs", async (c) => {
  try {
    const blogs = await kv.getByPrefix('blog:');
    
    // Sort by creation date (newest first)
    const sortedBlogs = blogs.sort((a: any, b: any) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    return c.json(sortedBlogs);
  } catch (error) {
    console.error('Get blogs error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get single blog by ID or slug (public)
app.get("/make-server-eba3bb87/blogs/:identifier", async (c) => {
  try {
    const identifier = c.req.param('identifier');
    
    // Try to get by ID first
    let blog = await kv.get(`blog:${identifier}`);
    
    // If not found, search by slug
    if (!blog) {
      const allBlogs = await kv.getByPrefix('blog:');
      blog = allBlogs.find((b: any) => b.slug === identifier);
    }
    
    if (!blog) {
      return c.json({ error: 'Blog not found' }, 404);
    }
    
    return c.json(blog);
  } catch (error) {
    console.error('Get blog error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Create blog (admin only)
app.post("/make-server-eba3bb87/blogs", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const blogData = await c.req.json();
    const blogId = crypto.randomUUID();
    
    const blog = {
      id: blogId,
      title: blogData.title,
      slug: blogData.slug,
      excerpt: blogData.excerpt,
      content: blogData.content,
      image: blogData.image || '',
      author: blogData.author,
      status: blogData.status || 'published',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    await kv.set(`blog:${blogId}`, blog);
    return c.json(blog);
  } catch (error) {
    console.error('Create blog error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Update blog (admin only)
app.put("/make-server-eba3bb87/blogs/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const blogData = await c.req.json();
    const existingBlog = await kv.get(`blog:${id}`);
    
    if (!existingBlog) {
      return c.json({ error: 'Blog not found' }, 404);
    }
    
    const updatedBlog = {
      ...existingBlog,
      title: blogData.title,
      slug: blogData.slug,
      excerpt: blogData.excerpt,
      content: blogData.content,
      image: blogData.image || '',
      author: blogData.author,
      status: blogData.status,
      updatedAt: new Date().toISOString(),
    };
    
    await kv.set(`blog:${id}`, updatedBlog);
    return c.json(updatedBlog);
  } catch (error) {
    console.error('Update blog error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Delete blog (admin only with master password)
app.delete("/make-server-eba3bb87/blogs/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const { masterPassword } = await c.req.json();
    
    // Verify master password
    const isValid = await verifyMasterPassword(masterPassword);
    if (!isValid) {
      return c.json({ error: 'Invalid master password' }, 403);
    }
    
    const blog = await kv.get(`blog:${id}`);
    if (!blog) {
      return c.json({ error: 'Blog not found' }, 404);
    }
    
    await kv.del(`blog:${id}`);
    return c.json({ success: true, message: 'Blog deleted' });
  } catch (error) {
    console.error('Delete blog error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== CATEGORIES MANAGEMENT ==========

// Get all categories (public)
app.get("/make-server-eba3bb87/categories", async (c) => {
  try {
    const categories = await kv.getByPrefix('category:');
    
    // Sort by order
    const sortedCategories = categories.sort((a: any, b: any) => a.order - b.order);
    
    return c.json(sortedCategories);
  } catch (error) {
    console.error('Get categories error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get single category
app.get("/make-server-eba3bb87/categories/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const category = await kv.get(`category:${id}`);
    
    if (!category) {
      return c.json({ error: 'Category not found' }, 404);
    }
    
    return c.json(category);
  } catch (error) {
    console.error('Get category error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Create category (admin only)
app.post("/make-server-eba3bb87/categories", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const categoryData = await c.req.json();
    const id = `cat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Get current categories to determine order
    const existingCategories = await kv.getByPrefix('category:');
    const maxOrder = existingCategories.length > 0 
      ? Math.max(...existingCategories.map((c: any) => c.order || 0))
      : -1;
    
    const category = {
      id,
      name: categoryData.name,
      image: categoryData.image,
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
    };
    
    await kv.set(`category:${id}`, category);
    return c.json(category);
  } catch (error) {
    console.error('Create category error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Update category (admin only)
app.put("/make-server-eba3bb87/categories/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const categoryData = await c.req.json();
    const existing = await kv.get(`category:${id}`);
    
    if (!existing) {
      return c.json({ error: 'Category not found' }, 404);
    }
    
    const updatedCategory = {
      ...existing,
      name: categoryData.name,
      image: categoryData.image,
      updatedAt: new Date().toISOString(),
    };
    
    await kv.set(`category:${id}`, updatedCategory);
    return c.json(updatedCategory);
  } catch (error) {
    console.error('Update category error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Delete category (admin only)
app.delete("/make-server-eba3bb87/categories/:id", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const id = c.req.param('id');
    const category = await kv.get(`category:${id}`);
    
    if (!category) {
      return c.json({ error: 'Category not found' }, 404);
    }
    
    await kv.del(`category:${id}`);
    return c.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    console.error('Delete category error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Reorder categories (admin only)
app.post("/make-server-eba3bb87/categories/reorder", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    const { categories } = await c.req.json();
    
    // Update order for each category
    for (const cat of categories) {
      const existing = await kv.get(`category:${cat.id}`);
      if (existing) {
        existing.order = cat.order;
        await kv.set(`category:${cat.id}`, existing);
      }
    }
    
    return c.json({ success: true, message: 'Categories reordered' });
  } catch (error) {
    console.error('Reorder categories error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ========== SEED ACCESSORIES & GIFT CARDS ==========

// Seed gift cards and accessories (admin only)
app.post("/make-server-eba3bb87/seed-accessories", async (c) => {
  const admin = await verifyAdminToken(c);
  if (!admin) return c.json({ error: 'Unauthorized' }, 401);
  
  try {
    // First, ensure the "Accessories" category exists
    const existingCategories = await kv.getByPrefix('category:');
    const accessoriesCategory = existingCategories.find((cat: any) => cat.name === 'Accessories');
    
    if (!accessoriesCategory) {
      // Create the Accessories category
      const categoryId = `cat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const maxOrder = existingCategories.reduce((max: number, cat: any) => 
        Math.max(max, cat.order || 0), -1);
      
      const newCategory = {
        id: categoryId,
        name: 'Accessories',
        image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&q=80',
        order: maxOrder + 1,
        createdAt: new Date().toISOString(),
      };
      
      await kv.set(`category:${categoryId}`, newCategory);
    }
    
    const accessories = [
      {
        name: 'Puff Soul Gift Card - KSH 1,000',
        category: 'Accessories',
        price: 1000,
        discount: 0,
        description: 'Perfect for gifting! This digital gift card can be used for any purchase at Puff Soul. Valid for 12 months from purchase date. Gift card code will be sent via email after purchase.',
        images: [
          'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&q=80',
        ],
        status: 'active',
        stock: 100,
        featured: false,
      },
      {
        name: 'Puff Soul Gift Card - KSH 2,500',
        category: 'Accessories',
        price: 2500,
        discount: 0,
        description: 'Perfect for gifting! This digital gift card can be used for any purchase at Puff Soul. Valid for 12 months from purchase date. Gift card code will be sent via email after purchase.',
        images: [
          'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&q=80',
        ],
        status: 'active',
        stock: 100,
        featured: false,
      },
      {
        name: 'Puff Soul Gift Card - KSH 5,000',
        category: 'Accessories',
        price: 5000,
        discount: 0,
        description: 'Perfect for gifting! This digital gift card can be used for any purchase at Puff Soul. Valid for 12 months from purchase date. Gift card code will be sent via email after purchase.',
        images: [
          'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&q=80',
        ],
        status: 'active',
        stock: 100,
        featured: true,
      },
      {
        name: 'Premium Cleaning Kit',
        category: 'Accessories',
        price: 1200,
        discount: 15,
        description: 'Complete cleaning solution for all your smoking accessories. Includes pipe cleaners, cleaning solution, brushes, and microfiber cloth. Keep your pieces in pristine condition.',
        images: [
          'https://images.unsplash.com/photo-1585503604291-e4d0e8950df0?w=800&q=80',
        ],
        status: 'active',
        stock: 50,
        featured: false,
      },
      {
        name: 'Rolling Tray Set - Premium',
        category: 'Accessories',
        price: 850,
        discount: 0,
        description: 'Premium metal rolling tray with magnetic lid and storage compartment. Features smooth surface for easy rolling and cleaning. Includes matching funnel and scraper tool.',
        images: [
          'https://images.unsplash.com/photo-1574096079513-d8259312b785?w=800&q=80',
        ],
        status: 'active',
        stock: 30,
        featured: false,
      },
      {
        name: 'Smell Proof Bag - Large',
        category: 'Accessories',
        price: 1500,
        discount: 10,
        description: 'Activated carbon lined smell-proof bag with combination lock. Water-resistant exterior, multiple compartments for organization. Perfect for discreet storage and travel.',
        images: [
          'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
        ],
        status: 'active',
        stock: 25,
        featured: false,
      },
      {
        name: 'Herb Humidity Pack (5-Pack)',
        category: 'Accessories',
        price: 450,
        discount: 0,
        description: 'Two-way humidity control packs to maintain optimal freshness. Each pack lasts 2-4 months and ensures your herbs stay perfectly preserved without mold or dryness.',
        images: [
          'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80',
        ],
        status: 'active',
        stock: 75,
        featured: false,
      },
      {
        name: 'Silicone Dab Mat - Non-Stick',
        category: 'Accessories',
        price: 600,
        discount: 0,
        description: 'Heat-resistant silicone mat perfect for concentrates and dabbing. Easy to clean, non-stick surface. Protects your table and keeps your workspace organized.',
        images: [
          'https://images.unsplash.com/photo-1625772452859-1c03d5bf1137?w=800&q=80',
        ],
        status: 'active',
        stock: 40,
        featured: false,
      },
      {
        name: 'Premium Filter Tips (200-Pack)',
        category: 'Accessories',
        price: 350,
        discount: 0,
        description: 'Biodegradable filter tips made from natural cellulose. Pre-rolled and perforated for easy use. Improves smoking experience and reduces tar intake. Eco-friendly packaging.',
        images: [
          'https://images.unsplash.com/photo-1580870069867-74c57ee1bb07?w=800&q=80',
        ],
        status: 'active',
        stock: 100,
        featured: false,
      },
    ];

    const createdProducts = [];
    
    for (const accessory of accessories) {
      const id = `prod-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const sku = `SKU-${Date.now().toString().substr(-8)}`;
      
      const product = {
        id,
        sku,
        ...accessory,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      await kv.set(`product:${id}`, product);
      
      // Create initial inventory record
      await kv.set(`inventory:${id}`, {
        productId: id,
        stockIn: accessory.stock,
        stockOut: 0,
        remaining: accessory.stock,
        history: [{
          date: new Date().toISOString(),
          type: 'initial',
          quantity: accessory.stock,
          note: 'Initial stock - Seeded accessories'
        }]
      });
      
      createdProducts.push(product);
      
      // Small delay to ensure unique timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    
    return c.json({ 
      success: true, 
      message: `Successfully seeded ${createdProducts.length} accessories and gift cards`,
      products: createdProducts 
    });
  } catch (error) {
    console.error('Seed accessories error:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// ===== GOOGLE MAPS ENDPOINTS =====

// Get address autocomplete predictions
app.get('/make-server-eba3bb87/maps/autocomplete', async (c) => {
  const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
  
  if (!apiKey) {
    console.error('❌ Google Maps API key not configured');
    return c.json({ error: 'Google Maps API key not configured' }, 500);
  }

  const input = c.req.query('input');
  
  if (!input) {
    return c.json({ error: 'Input parameter is required' }, 400);
  }

  console.log(`🔍 Google Maps autocomplete request for: "${input}"`);

  try {
    // Fetch both address and geocode types to get comprehensive results
    // This will show areas/localities with the same name across different regions
    const addressUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}&components=country:ke|country:ug|country:tz&types=address`;
    const geocodeUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}&components=country:ke|country:ug|country:tz&types=geocode`;
    
    // Fetch both in parallel for faster response
    const [addressResponse, geocodeResponse] = await Promise.all([
      fetch(addressUrl),
      fetch(geocodeUrl)
    ]);
    
    const [addressData, geocodeData] = await Promise.all([
      addressResponse.json(),
      geocodeResponse.json()
    ]);

    console.log(`📍 Address API status: ${addressData.status}, predictions: ${addressData.predictions?.length || 0}`);
    console.log(`📍 Geocode API status: ${geocodeData.status}, predictions: ${geocodeData.predictions?.length || 0}`);

    // Combine and deduplicate results based on place_id
    const combinedPredictions = [];
    const seenPlaceIds = new Set();

    // Add address predictions first (more specific)
    if (addressData.predictions) {
      for (const prediction of addressData.predictions) {
        if (!seenPlaceIds.has(prediction.place_id)) {
          combinedPredictions.push(prediction);
          seenPlaceIds.add(prediction.place_id);
        }
      }
    }

    // Add geocode predictions (areas/localities)
    if (geocodeData.predictions) {
      for (const prediction of geocodeData.predictions) {
        if (!seenPlaceIds.has(prediction.place_id)) {
          combinedPredictions.push(prediction);
          seenPlaceIds.add(prediction.place_id);
        }
      }
    }

    console.log(`✅ Returning ${combinedPredictions.length} combined predictions`);

    // Return combined results with status from first response
    return c.json({
      predictions: combinedPredictions,
      status: addressData.status || geocodeData.status
    });
  } catch (error) {
    console.error('❌ Error fetching autocomplete predictions:', error);
    return c.json({ error: String(error) }, 500);
  }
});

// Get place details by place_id
app.get('/make-server-eba3bb87/maps/place-details', async (c) => {
  const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
  
  if (!apiKey) {
    return c.json({ error: 'Google Maps API key not configured' }, 500);
  }

  const placeId = c.req.query('place_id');
  
  if (!placeId) {
    return c.json({ error: 'place_id parameter is required' }, 400);
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(placeId)}&key=${apiKey}&fields=address_components,formatted_address`;
    
    const response = await fetch(url);
    const data = await response.json();

    return c.json(data);
  } catch (error) {
    console.error('Error fetching place details:', error);
    return c.json({ error: String(error) }, 500);
  }
});

Deno.serve(app.fetch);