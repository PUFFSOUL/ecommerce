# Quick Start Guide - New Features

## 🚀 Get Started in 3 Steps

### Step 1: Google Maps Setup (Optional but Recommended)

1. **Get your API key:**
   - Visit https://console.cloud.google.com/
   - Create/select a project
   - Enable "Places API" in APIs & Services > Library
   - Create API key in APIs & Services > Credentials

2. **Configure locally:**
   - Copy `.env.example` to `.env`
   - Replace `your_google_maps_api_key_here` with your actual key
   - Restart your dev server

3. **That's it!** The address autocomplete will now work in checkout

**Don't have time to set this up now?** No problem! The checkout form will work perfectly fine as a regular text input without the API key.

---

### Step 2: Test Inactivity Timeout (Already Active!)

The session timeout is already working - no setup required!

**To test it:**
1. Log in as a customer
2. Leave the page idle for 5 minutes
3. You'll see a notification and be logged out

**To prevent logout:**
- Just move your mouse, scroll, or click anywhere on the page
- The timer resets with any activity

---

### Step 3: Test Everything

**Checkout with Address Autocomplete:**
```
1. Add products to cart
2. Go to checkout
3. Start typing an address in the address field
4. Select from Google suggestions
5. Watch city and postal code auto-fill!
```

**Session Management:**
```
1. Sign up or log in as a customer
2. Browse the shop, add to cart, etc. → Session stays active
3. Leave page idle → After 5 minutes, automatic logout
4. Get notification → "Please log in again to continue"
```

---

## 📝 Important Notes

### For Address Autocomplete:
- ✅ Works in Kenya and worldwide
- ✅ Auto-fills city and postal code
- ✅ Automatically calculates shipping (250 KSH for Nairobi, 500 KSH for others)
- ✅ Falls back to regular input if no API key

### For Session Timeout:
- ✅ Only affects logged-in customers
- ✅ Timer resets on any user activity
- ✅ Shows friendly notification
- ✅ Works across all pages
- ✅ Does NOT affect admin sessions (admins can work uninterrupted)

---

## 🔧 Troubleshooting

**Address autocomplete not working?**
- Check that you've added the API key to `.env`
- Verify Places API is enabled in Google Cloud
- Restart your dev server
- Check browser console for errors

**Session timeout not working?**
- It should work automatically!
- Make sure you're logged in as a CUSTOMER (not admin)
- Check console for timer logs

**Need help?**
- See `GOOGLE_MAPS_SETUP.md` for detailed Google Maps setup
- See `SESSION_MANAGEMENT.md` for session details
- See `FEATURES_SUMMARY.md` for complete overview

---

## 🎉 You're All Set!

Both features are now live and working. The session timeout is already protecting your customers, and the address autocomplete will work as soon as you add your Google Maps API key!
