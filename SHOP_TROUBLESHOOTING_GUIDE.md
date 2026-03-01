# Shop Page Troubleshooting Guide

## Problem: "No Products Available" message on Shop page

If you're seeing the "No Products Available" message even though products exist in the Admin Panel, follow these steps:

---

## Step 1: Use the Debug Page

We've created a special debug page to help diagnose the issue.

1. Navigate to: **`/debug-shop`** in your browser
2. Click **"Run Connection Tests"**
3. Review the results:
   - ✅ **All tests PASS** = Everything is working, issue is with product data
   - ❌ **Tests FAIL** = Connection or configuration issue

---

## Step 2: Check if Products Exist in Database

### Option A: Via Admin Panel
1. Go to `/admin/login`
2. Enter master password: `PuffSoul2026`
3. Navigate to **Products** section
4. Check if any products are listed
5. If NO products exist → **Create a product** (see Step 3)
6. If products DO exist → **Check product status** (see Step 4)

### Option B: Via Debug Page
1. Go to `/debug-shop`
2. Run connection tests
3. Look at the "Get Products" test results
4. Check the `productCount` field
   - **0 products** = No products in database
   - **1+ products** = Products exist, check their status

---

## Step 3: Create Your First Product

If no products exist in the database:

1. Go to **Admin Panel** → **Products**
2. Click **"Add Product"**
3. Fill in required fields:
   - **Name**: e.g., "Classic Glass Bong"
   - **Category**: Select from dropdown (e.g., "Bongs & Water Pipes")
   - **Price**: e.g., 2500
   - **Description**: Add product description
   - **Status**: **MUST be "Active"** (not "Archived")
   - **Images**: Add at least one product image URL or upload
4. Click **"Add Product"**
5. Go to `/shop` and refresh - product should now appear!

### Quick Seed Option
If you want to quickly add sample products:
1. Go to **Admin Panel** → **Products**
2. Click **"Seed Accessories"** button
3. This will add gift cards and accessories to your catalog
4. Refresh `/shop` to see the new products

---

## Step 4: Check Product Status

Products must have `status: "active"` to appear on the Shop page.

### In Admin Panel:
1. Go to **Products** section
2. Find your product in the list
3. Look at the **Status** column
4. If status is **"Archived"** → Click Edit and change to **"Active"**
5. Save the product
6. Refresh `/shop` page

### Why aren't archived products showing?
- The Shop page filters out archived products intentionally
- This allows admins to hide products without deleting them
- Only "Active" products are visible to customers

---

## Step 5: Check Browser Console

### Open Developer Tools:
- **Chrome/Edge**: Press `F12` or `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
- **Firefox**: Press `F12` or `Ctrl+Shift+K` (Windows) / `Cmd+Option+K` (Mac)
- **Safari**: Enable Developer menu in Preferences, then `Cmd+Option+C`

### Look for Shop Logs:
Check for messages starting with `🛒 [Shop]`:

```
✅ Good logs (products working):
🛒 [Shop] Loading products - User authenticated: true
🛒 [Shop] Products loaded from API: 5
🛒 [Shop] Active products after filtering: 5
✅ [Shop] Products successfully loaded

❌ Problem logs (products not loading):
🛒 [Shop] Loading products
❌ [Shop] Error loading products: [error message]
🛒 [Shop] Active products after filtering: 0
```

### Look for Server Logs:
Check for messages starting with `📦 [GET /products]`:

```
✅ Good logs:
📦 [GET /products] Public endpoint accessed
📦 [GET /products] Found 5 total products in database
📦 [GET /products] Active products: 5, Archived: 0

❌ Problem logs:
📦 [GET /products] Found 0 total products in database
```

---

## Step 6: Check Network Requests

### In Developer Tools:
1. Go to **Network** tab
2. Refresh the Shop page
3. Look for request to `/products`
4. Click on the request to inspect it

### Check Response:
- **Status: 200 OK** = Request successful
- **Status: 404** = Endpoint not found (server issue)
- **Status: 500** = Server error
- **Failed to fetch** = Network/CORS issue

### Check Response Data:
- Click on the `/products` request
- Go to **Response** or **Preview** tab
- Should see an array of products: `[{...}, {...}]`
- If empty array `[]` = No products in database
- If error message = Server problem

---

## Common Issues & Solutions

### Issue 1: "Failed to fetch" error
**Cause**: Edge Function not deployed or CORS issue
**Solution**:
- Verify Supabase Edge Function is deployed
- Check CORS headers in `/supabase/functions/server/index.tsx`
- Try the `/debug-shop` page to test connection

### Issue 2: Products exist but show 0 on Shop page
**Cause**: All products are archived
**Solution**:
- Go to Admin Panel → Products
- Change product status from "Archived" to "Active"
- Save and refresh Shop page

### Issue 3: Some products show, others don't
**Cause**: Mixed product statuses
**Solution**:
- Only "Active" products appear on Shop
- Check each product's status in Admin Panel
- Update archived products to "Active" if needed

### Issue 4: Products show in Admin but not in Shop
**Cause**: Product status or API communication issue
**Solution**:
1. Verify products have `status: "active"`
2. Check browser console for errors
3. Use `/debug-shop` to verify API connection
4. Try logging out and viewing as guest

### Issue 5: Empty array returned from API
**Cause**: No products in database
**Solution**:
- Create products via Admin Panel → Products → Add Product
- OR use "Seed Accessories" button for quick sample data

---

## Testing Checklist

- [ ] Products exist in Admin Panel
- [ ] Products have status "Active" (not "Archived")
- [ ] `/debug-shop` shows successful connection tests
- [ ] Browser console shows products loaded: `🛒 [Shop] Active products after filtering: X`
- [ ] Network tab shows `/products` request returns 200 OK
- [ ] Response contains product array with data
- [ ] Shop page displays products in grid

---

## Still Not Working?

### Verify Complete Setup:

1. **Supabase Connection**:
   - Project ID: Check `/utils/supabase/info.tsx`
   - API Base URL should be: `https://[projectId].supabase.co/functions/v1/make-server-eba3bb87`

2. **Edge Function Deployment**:
   - Verify `/supabase/functions/server/index.tsx` is deployed
   - Check Supabase dashboard for function status

3. **Database (KV Store)**:
   - Products are stored with prefix `product:`
   - Check KV store has product entries

4. **Frontend API Call**:
   - Uses `apiCall('/products')` from `/src/lib/supabase.ts`
   - No authentication required for viewing products
   - Works for both logged-in and guest users

---

## Quick Fix Workflow

**If you have NO products:**
1. Admin Login → Products → Add Product
2. Fill in details with status "Active"
3. Save product
4. Refresh `/shop` → Should see product!

**If you have products but they don't show:**
1. Admin Login → Products
2. Find your products
3. Check status is "Active" (not "Archived")
4. Edit and change status if needed
5. Refresh `/shop` → Should see products!

**If API is failing:**
1. Go to `/debug-shop`
2. Run connection tests
3. Check which test fails
4. Review error messages
5. Check Edge Function deployment

---

## Debug Page URL

Always start troubleshooting at: **`/debug-shop`**

This page will show you:
- ✅ Configuration status
- ✅ API connection health
- ✅ Product count
- ✅ Full product data
- ✅ Detailed error messages

---

## Need More Help?

Check the browser console (F12) for detailed error messages. All logs are prefixed with:
- `🛒 [Shop]` - Frontend shop page logs
- `📦 [GET /products]` - Backend API logs
- `❌` - Error messages
- `✅` - Success messages

The logs will tell you exactly what's happening!
