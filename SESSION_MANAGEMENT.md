# Session Management & Security

## Inactivity Timeout

The Puff Soul e-commerce site includes automatic session timeout based on user inactivity to protect customer accounts.

### How It Works

1. **5-Minute Timeout**: If a logged-in customer is inactive for 5 minutes, they will be automatically logged out
2. **Activity Detection**: The system monitors various user interactions including:
   - Mouse movements
   - Mouse clicks
   - Keyboard inputs
   - Scrolling
   - Touch events (mobile)

3. **Notifications**: When logged out due to inactivity, users see a friendly notification:
   - "You have been logged out due to inactivity"
   - "Please log in again to continue"

### Benefits

- **Security**: Protects customer accounts when they leave their device unattended
- **Privacy**: Ensures sensitive information isn't exposed in public spaces
- **Automatic**: No configuration needed - works out of the box

### Implementation Details

- The timeout **ONLY** starts counting when there's no user activity
- Any interaction with the page resets the timer
- The timeout is **ONLY** active when a user is logged in
- Anonymous/guest users are not affected

## Session Persistence

Sessions are designed to persist across browser refreshes and tabs:

- **Token Refresh**: Access tokens are automatically refreshed when expired
- **LocalStorage**: User credentials are securely stored in browser localStorage
- **Validation**: Tokens are validated on app startup

## Security Notes

- Sessions expire after prolonged inactivity (5 minutes)
- Tokens are validated with Supabase Auth on every protected request
- Refresh tokens are used to maintain sessions without requiring re-login
- All authentication traffic uses HTTPS in production
