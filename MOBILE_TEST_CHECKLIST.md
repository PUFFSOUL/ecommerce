# Mobile Testing Checklist

## Quick Test Guide for Mobile Responsiveness

### 🏠 Home Page
- [ ] Hero text is readable on small screens (not cut off)
- [ ] "Explore Collection" button is fully visible and tappable
- [ ] Category cards display properly in single column on mobile
- [ ] "Why Choose Us" section stacks vertically
- [ ] Images load and display correctly
- [ ] Animations don't lag or stutter
- [ ] Scroll indicator is visible

### 🛍️ Shop Page
- [ ] Product grid shows 1 column on mobile, 2+ on larger screens
- [ ] Category filter dropdown works smoothly
- [ ] Product images display correctly
- [ ] "Add to Cart" buttons are easily tappable
- [ ] Price displays clearly
- [ ] No horizontal scrolling (except intentional)

### 📦 Product Detail Page
- [ ] Product images are large enough to see details
- [ ] Image gallery navigation arrows are visible and tappable
- [ ] Thumbnail images display in rows of 3 on mobile
- [ ] Quantity selector buttons are easy to tap
- [ ] "Add to Cart" button is prominent and works
- [ ] Product description is readable
- [ ] No text overflow

### 🛒 Checkout Page
- [ ] Cart items display clearly
- [ ] Product images in cart are visible but not too large
- [ ] Quantity +/- buttons are tappable
- [ ] Remove button is accessible
- [ ] Form fields stack vertically on mobile
- [ ] Google Maps autocomplete works on mobile
- [ ] Keyboard doesn't obscure input fields
- [ ] Order summary is clearly visible
- [ ] "Place Order" button is accessible

### 👤 Customer Dashboard
- [ ] Welcome message displays properly
- [ ] Loyalty points card is readable
- [ ] Tabs scroll horizontally if needed
- [ ] Tab icons are visible
- [ ] Orders display with all information visible
- [ ] Order status progress bar works
- [ ] Favorites grid shows 1-2 columns on mobile
- [ ] Product cards in favorites are complete

### ℹ️ About Page
- [ ] Heading sizes are appropriate
- [ ] Tab navigation wraps or scrolls properly
- [ ] Shortened tab labels on mobile make sense
- [ ] Content cards are readable
- [ ] Feature checkmarks align properly
- [ ] Stats display prominently
- [ ] "Our Story" section is comfortable to read

### 📧 Contact Page
- [ ] Form is easy to use on mobile
- [ ] Input fields have enough space
- [ ] Submit button is clearly visible
- [ ] Contact information cards stack properly
- [ ] Icons and text align correctly
- [ ] Map (if any) displays appropriately

### 📝 Blog Pages
- [ ] Blog cards display in single column on mobile
- [ ] Images load and fit properly
- [ ] Text is readable (not too small)
- [ ] "Read More" links are tappable
- [ ] Blog detail page text is comfortable to read
- [ ] Back navigation works

### 🔐 Auth Pages (Login/Signup)
- [ ] Form is centered and readable
- [ ] Input fields are full-width on mobile
- [ ] Password visibility toggle works
- [ ] Submit button is clearly visible
- [ ] Avatar selector (signup) displays properly
- [ ] Error messages are readable
- [ ] Links to switch between login/signup work

### 🧭 Navigation
- [ ] Hamburger menu icon is visible
- [ ] Mobile menu opens smoothly
- [ ] All menu items are accessible
- [ ] Cart icon shows item count
- [ ] User profile/avatar displays correctly
- [ ] Menu closes when clicking outside
- [ ] Navigation doesn't cover content

### 🦶 Footer
- [ ] All sections stack properly on mobile
- [ ] Links are easily tappable
- [ ] Contact information is readable
- [ ] Social media icons are visible
- [ ] Copyright text displays correctly
- [ ] Admin link is accessible but subtle

## Device-Specific Tests

### Small Phones (320px - 375px)
- [ ] iPhone SE / Small Android phones
- [ ] No horizontal scrolling
- [ ] All text is readable
- [ ] Buttons are tappable
- [ ] Forms are usable

### Standard Phones (375px - 428px)
- [ ] iPhone 12/13/14 / Standard Android
- [ ] Layout looks balanced
- [ ] Images display well
- [ ] Spacing feels comfortable

### Large Phones (428px+)
- [ ] iPhone Pro Max / Android phablets
- [ ] Content doesn't look too stretched
- [ ] Proper use of available space
- [ ] Still feels like mobile experience

### Tablets (768px - 1024px)
- [ ] iPad / Android Tablets
- [ ] Multi-column layouts appear
- [ ] Desktop-like features start showing
- [ ] Touch targets still appropriate
- [ ] Landscape mode works well

## Interaction Tests

### Touch & Gestures
- [ ] All buttons respond to touch
- [ ] No accidental double-taps
- [ ] Swipe navigation works (image galleries)
- [ ] Pull-to-refresh doesn't break layout
- [ ] Pinch-to-zoom works where appropriate

### Forms & Inputs
- [ ] Keyboard appears when tapping inputs
- [ ] Keyboard type is appropriate (email, number, etc.)
- [ ] Can scroll to see submit button with keyboard open
- [ ] Autocomplete works
- [ ] Google Maps autocomplete loads
- [ ] Dropdown/select menus work

### Scrolling
- [ ] Smooth scrolling throughout site
- [ ] No janky animations
- [ ] Sticky elements (nav, sidebar) work properly
- [ ] Infinite scroll (if any) works
- [ ] Scroll position is maintained when navigating back

### Performance
- [ ] Pages load within 3 seconds on 3G
- [ ] Images load progressively
- [ ] No layout shift while loading
- [ ] Animations are smooth (60fps)
- [ ] No memory leaks on long sessions

## Cross-Browser Mobile Testing

### iOS Safari
- [ ] Checkout with Safari on iPhone
- [ ] Home screen add (PWA) works
- [ ] Viewport height issues handled
- [ ] Touch events work
- [ ] Forms autofill works

### Android Chrome
- [ ] Full site functionality
- [ ] Material Design patterns feel native
- [ ] Back button works correctly
- [ ] Download/install prompt works

### Firefox Mobile
- [ ] All pages render correctly
- [ ] JavaScript works properly
- [ ] Forms function correctly

### Samsung Internet
- [ ] Site displays properly
- [ ] All features work
- [ ] Performance is acceptable

## Accessibility Mobile Tests

### Screen Reader
- [ ] VoiceOver (iOS) can navigate site
- [ ] TalkBack (Android) works properly
- [ ] All buttons have labels
- [ ] Form fields have proper labels
- [ ] Images have alt text

### Contrast & Visibility
- [ ] Text is readable in bright sunlight
- [ ] Focus states are clearly visible
- [ ] Error messages are noticeable
- [ ] Loading states are clear

### Text Sizing
- [ ] Can zoom to 200% without breaking
- [ ] Text reflows properly when zoomed
- [ ] No text disappears when zoomed

## Network Conditions

### 4G/LTE
- [ ] Fast loading
- [ ] Images load quickly
- [ ] Smooth experience

### 3G
- [ ] Acceptable loading times
- [ ] Progressive image loading
- [ ] Functionality works

### Slow 3G
- [ ] Basic functionality works
- [ ] Loading indicators appear
- [ ] Graceful degradation

### Offline
- [ ] Meaningful error messages
- [ ] Cached content available
- [ ] Can retry when connection restored

## Common Issues to Watch For

### Layout Issues
- ❌ Horizontal scrolling (unless intentional)
- ❌ Text cut off or hidden
- ❌ Overlapping elements
- ❌ Buttons too small to tap
- ❌ Images distorted or wrong aspect ratio

### Performance Issues
- ❌ Slow page loads (>3 seconds)
- ❌ Janky animations or scrolling
- ❌ High memory usage
- ❌ Battery drain

### Interaction Issues
- ❌ Buttons not responding to tap
- ❌ Accidental clicks on wrong elements
- ❌ Keyboard covering inputs
- ❌ Can't close modals/menus

### Visual Issues
- ❌ Text too small to read
- ❌ Low contrast
- ❌ Icons unclear or pixelated
- ❌ Wrong colors or themes

## Quick Win Checks ✨

1. **The "Mom Test"**: Can your mom use it easily on her phone?
2. **The "One Thumb Test"**: Can you use it with just your thumb?
3. **The "Glance Test"**: Is key information visible at a glance?
4. **The "Sunlight Test"**: Is it readable in bright daylight?
5. **The "Patience Test"**: Does it load fast enough to keep attention?

---

**Tip**: Use Chrome DevTools Device Mode for initial testing, but always test on real devices before launch!

**Priority**: Test on the most common devices your customers use. In Kenya, focus on mid-range Android devices and iPhones.
