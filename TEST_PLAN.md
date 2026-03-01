# Testing Plan for New Features

## Google Maps Address Autocomplete

### Prerequisites
- Google Maps API key configured in `.env`
- Places API enabled in Google Cloud Console
- Dev server restarted after adding API key

### Test Cases

#### TC1: Basic Autocomplete Functionality
**Steps:**
1. Add items to cart
2. Navigate to checkout page
3. Click on the address field
4. Start typing a real address (e.g., "123 Main Street, Nairobi")

**Expected Result:**
- Dropdown appears with address suggestions from Google Maps
- Suggestions update as you type

#### TC2: Address Selection and Auto-Fill
**Steps:**
1. Type an address in the address field
2. Click on one of the suggested addresses

**Expected Result:**
- Address field fills with the selected address
- City field auto-fills with the city name
- Postal code field auto-fills (if available)

#### TC3: Shipping Fee Calculation
**Steps:**
1. Select an address in Nairobi
2. Check the shipping fee in order summary
3. Clear the form and select an address outside Nairobi
4. Check the shipping fee again

**Expected Result:**
- Nairobi addresses: 250 KSH shipping
- Non-Nairobi addresses: 500 KSH shipping
- Shipping fee updates automatically when city changes

#### TC4: Fallback Without API Key
**Steps:**
1. Remove or comment out `VITE_GOOGLE_MAPS_API_KEY` from `.env`
2. Restart dev server
3. Go to checkout page
4. Try to use the address field

**Expected Result:**
- Address field works as a regular text input
- No autocomplete dropdown
- No errors in console
- Form submission still works

#### TC5: Manual Entry
**Steps:**
1. With API key configured, go to checkout
2. Type in address field but don't select from dropdown
3. Manually fill city and postal code
4. Submit form

**Expected Result:**
- Form accepts manual entry
- Checkout completes successfully

---

## Inactivity Session Timeout

### Prerequisites
- Customer account created and able to log in

### Test Cases

#### TC1: Basic Timeout Functionality
**Steps:**
1. Log in as a customer
2. Leave the browser tab completely idle
3. Wait exactly 5 minutes
4. Observe the page

**Expected Result:**
- After 5 minutes, user is logged out
- Toast notification appears: "You have been logged out due to inactivity"
- User is no longer authenticated
- Protected pages redirect to login

#### TC2: Activity Reset
**Steps:**
1. Log in as a customer
2. Wait 4 minutes without interaction
3. Move the mouse
4. Wait another 4 minutes without interaction
5. Move the mouse again

**Expected Result:**
- User remains logged in
- Each interaction resets the 5-minute timer
- No logout occurs as long as there's periodic activity

#### TC3: Various Activity Types
**Steps:**
1. Log in as a customer
2. Wait 4 minutes
3. Perform ONE of these actions:
   - Scroll the page
   - Click anywhere
   - Press a key
   - Touch the screen (mobile)
4. Wait 4 more minutes
5. Repeat

**Expected Result:**
- Any activity type resets the timer
- User stays logged in with any interaction

#### TC4: Multiple Tabs
**Steps:**
1. Log in as a customer
2. Open the site in a second tab
3. In tab 1: Stay idle for 5 minutes
4. In tab 2: Move the mouse

**Expected Result:**
- Activity in one tab affects all tabs
- User stays logged in if active in any tab

#### TC5: Guest Users Not Affected
**Steps:**
1. Visit the site without logging in
2. Browse products for 10+ minutes
3. Add items to cart
4. Wait idle for 10+ minutes

**Expected Result:**
- Cart remains intact
- No logout or timeout occurs
- Guest users can browse indefinitely

#### TC6: Console Logging (Debug)
**Steps:**
1. Open browser console (F12)
2. Log in as a customer
3. Observe console messages

**Expected Result:**
- On login: "⏱️ Inactivity timer started - will logout after 5 minutes of inactivity"
- On timeout: "⏰ User inactive for 5 minutes - triggering timeout"
- On logout: "⏰ Session expired due to inactivity"

#### TC7: Notification Display
**Steps:**
1. Log in as a customer
2. Wait 5 minutes idle
3. Observe the notification

**Expected Result:**
- Toast notification appears on screen
- Title: "You have been logged out due to inactivity"
- Description: "Please log in again to continue"
- Duration: 5 seconds

#### TC8: Re-login After Timeout
**Steps:**
1. Log in as a customer
2. Wait for timeout (5 minutes)
3. Click "Login" and log in again
4. Verify session works normally

**Expected Result:**
- Can log back in immediately
- New session starts with fresh 5-minute timer
- All features work normally

---

## Integration Testing

### Test Case: Complete Checkout Flow
**Steps:**
1. Log in as customer
2. Browse shop and add items to cart
3. Go to checkout
4. Use Google Maps autocomplete to select address
5. Verify city and postal code auto-fill
6. Verify shipping fee calculation
7. Complete the order
8. Check customer dashboard for order

**Expected Result:**
- Entire flow works smoothly
- Address autocomplete enhances UX
- Session stays active during checkout
- Order is saved with correct address

### Test Case: Timeout During Checkout
**Steps:**
1. Log in as customer
2. Add items to cart
3. Go to checkout
4. Fill in name and email
5. Leave page idle for 5 minutes

**Expected Result:**
- User is logged out after 5 minutes
- Notification appears
- Cart data is preserved (localStorage)
- User can log back in and complete checkout

---

## Performance Testing

### Test Case: Address Autocomplete Response Time
**Expected:**
- Autocomplete suggestions appear within 500ms of typing
- No lag or freezing when selecting an address

### Test Case: Memory Leaks
**Steps:**
1. Log in and out multiple times
2. Let timeouts occur several times
3. Check browser memory usage

**Expected:**
- No memory leaks from timeout timers
- Event listeners properly cleaned up
- Browser performance remains stable

---

## Browser Compatibility

Test both features in:
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Mobile Chrome (Android)

---

## Security Testing

### Test Case: Token Validation
**Steps:**
1. Log in
2. Open DevTools > Application > LocalStorage
3. Delete `accessToken`
4. Try to access protected pages

**Expected:**
- User is logged out
- Redirected to login page

### Test Case: Manual Timeout
**Steps:**
1. Log in
2. Open DevTools > Console
3. Run: `localStorage.clear()`

**Expected:**
- Session ends
- User treated as logged out

---

## Known Limitations

1. **Google Maps API Key Required**: Address autocomplete only works with valid API key
2. **Timeout Across Tabs**: Activity in one tab resets timer for all tabs (by design)
3. **Mobile Considerations**: On mobile, touch events count as activity
4. **Console Logs**: Debug logs visible in production (consider removing for production build)

---

## Success Criteria

✅ All test cases pass
✅ No console errors
✅ Features work on all supported browsers
✅ Performance is acceptable
✅ User experience is smooth and intuitive
✅ Fallback modes work correctly
