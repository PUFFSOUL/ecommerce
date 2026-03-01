# Google Maps Address Autocomplete Setup

The Puff Soul checkout page includes Google Maps address autocomplete to make it easier for customers to enter their shipping address.

## Setup Instructions

### 1. Get a Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Places API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Places API"
   - Click "Enable"
4. Create an API Key:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "API Key"
   - Copy your API key

**IMPORTANT:** You'll need to enable billing on your Google Cloud project for the Maps APIs to work. Google provides $200 in free credits monthly which should cover typical usage.

### 2. Configure the API Key

#### For Local Development:
1. Create a `.env` file in the root directory (copy from `.env.example`)
2. Add your API key:
   ```
   VITE_GOOGLE_MAPS_API_KEY=YOUR_API_KEY_HERE
   ```
3. Save the file and restart your development server

**Note:** Never commit your `.env` file to version control. It's already included in `.gitignore`.

#### For Production (Supabase):
The API key has already been configured in your Supabase secrets as `GOOGLE_MAPS_API_KEY`.

To update it:
1. The system will prompt you to enter the key when needed
2. Or you can manually update it in your Supabase dashboard under Edge Function secrets

### 3. Optional: Restrict Your API Key

For security, it's recommended to restrict your API key:

1. Go to "APIs & Services" > "Credentials"
2. Click on your API key
3. Under "API restrictions":
   - Select "Restrict key"
   - Enable only "Places API"
4. Under "Application restrictions":
   - For development: Select "HTTP referrers" and add `http://localhost:*`
   - For production: Add your production domain

### 4. Test the Feature

1. Go to the checkout page
2. Start typing an address in the address field
3. You should see autocomplete suggestions from Google Maps
4. Select an address to auto-fill the city and postal code fields

## Troubleshooting

### Address autocomplete not working?
- Check that your API key is correctly set in `.env`
- Verify the Places API is enabled in Google Cloud Console
- Check the browser console for error messages
- Make sure you've restarted your dev server after adding the key

### "This page can't load Google Maps correctly" error?
- Your API key may be invalid or restricted
- Check your API key restrictions in Google Cloud Console
- Make sure billing is enabled on your Google Cloud project (required for Maps APIs)

## Fallback Mode

If no API key is configured, the address field will work as a regular text input. Customers can still manually enter their address, city, and postal code.