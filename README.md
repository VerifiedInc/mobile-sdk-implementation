# Verified Mobile SDK Implementation Guide

This repository contains a reference implementation for integrating Verified's 1-Click service into mobile applications using WebViews. The implementation demonstrates how to securely incorporate Verified's credential sharing functionality within a React Native application.

## Overview

The Verified Mobile SDK allows users to securely share their credentials with just one click from within your mobile application. This implementation uses WebViews to display the Verified interface and manages communication between the mobile app and Verified's services.

## Key Features

- Session key generation and management
- WebView integration with Verified's services
- Event handling for user interactions
- Cross-platform compatibility (iOS and Android)
- Error handling and retry logic

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/VerifiedInc/mobile-sdk-implementation.git
   cd mobile-sdk-implementation
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up your API key in `.env` file:
   ```
   VERIFIED_API_KEY=your_api_key_here
   ```

4. Start the development server:
   ```bash
   npx expo start
   ```

## Integration Steps

### 1. Session Key Generation

To use the Verified SDK, you first need to generate a session key:

```typescript
import { useSessionKey, FeatureEnvEnum } from '@/hooks/useSessionKey';

// Using the hook to handle session key generation
const {
  sessionKey,
  isLoading,
  error,
  refreshSessionKey
} = useSessionKey({
  apiKey: 'your_api_key_here',
  environment: FeatureEnvEnum.Production,  // Use Production or Sandbox
  autoInitialize: true  // Automatically fetch session key
});
```

The session key is a unique identifier that connects the user's session to your Verified integration.

### 2. WebView Configuration

The core of the integration is the `VerifiedSdk` component, which configures a WebView to display Verified's interface:

```typescript
import VerifiedSdk from '@/components/VerifiedSdk';

// Using the VerifiedSdk component
<VerifiedSdk
  sessionKey={sessionKey}
  environment="production"  // Use 'production' or 'sandbox'
  onResult={handleResult}
  onError={handleError}
/>
```

### 3. Communication Bridge

The SDK injects JavaScript into the WebView to establish a communication bridge between your app and Verified's interface:

```javascript
// This happens internally in the VerifiedSdk component
const injectedJavaScript = `
  (function() {
    window.addEventListener('message', function(event) {
      if (event.data && event.data.source === 'Verified.Client') {
        window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
      }
    });
    true;
  })();
`;
```

### 4. Handling Events

Set up handlers for the various events from the SDK:

```typescript
// Handle successful credential sharing
const handleResult = (result) => {
  if (result.type === 'USER_SHARED_CREDENTIALS') {
    // User has shared their credentials
    console.log('Identity UUID:', result.identityUuid);
  } else if (result.type === 'USER_OPTED_OUT') {
    // User opted out of sharing
  }
};

// Handle errors
const handleError = (error) => {
  switch (error.reason) {
    case 'INVALID_SESSION_KEY':
      // Handle invalid session key
      break;
    case 'SESSION_TIMEOUT':
      // Handle session timeout
      break;
    case 'SHARE_CREDENTIALS_ERROR':
      // Handle credential sharing error
      break;
  }
};
```

## Available Events

The Verified SDK emits the following events:

- `USER_SHARED_CREDENTIALS`: User has successfully shared their credentials
- `USER_OPTED_OUT`: User chose not to share credentials
- `INVALID_SESSION_KEY`: The provided session key is invalid
- `SESSION_TIMEOUT`: The session has expired
- `SHARE_CREDENTIALS_ERROR`: An error occurred during credential sharing

## Security Considerations

The implementation includes several security measures:

- User Agent customization for proper mobile rendering
- Origin whitelisting to prevent malicious sites
- Navigation restrictions to maintain secure context
- Secure communication between the app and WebView

## Production vs. Sandbox Environments

For development and testing, use the sandbox environment:

```typescript
environment: FeatureEnvEnum.Sandbox
// or directly in the VerifiedSdk component:
environment="sandbox"
```

For production applications, use the production environment:

```typescript
environment: FeatureEnvEnum.Production
// or directly in the VerifiedSdk component:
environment="production"
```

## Obtaining Your Own Session Key

In a production application, you'll need to implement your own server-side method to obtain session keys from Verified's API. Our sample code uses a React hook, but the core logic is as follows:

```typescript
// Server-side code (Node.js example)
async function getVerifiedSessionKey(apiKey, phoneNumber = null) {
  const headers = {
    'Authorization': apiKey,
    'Content-Type': 'application/json'
  };

  // Optional payload with phone number if you want to pre-fill the form
  const payload = phoneNumber ? { phoneNumber } : undefined;

  // Choose the appropriate URL based on your environment
  const baseUrl = 'https://api.verified.inc'; // For production
  // const baseUrl = 'https://core-api.sandbox-verifiedinc.com/v2'; // For sandbox

  const response = await fetch(`${baseUrl}/client/1-click`, {
    method: 'POST',
    headers,
    body: payload ? JSON.stringify(payload) : undefined
  });

  if (!response.ok) {
    throw new Error(`Failed to get session key: ${response.status}`);
  }

  const data = await response.json();
  return data.sessionKey;
}
```

This server-side function should be wrapped by an API endpoint in your application that your mobile app can call to obtain a fresh session key. Never expose your Verified API key directly in your mobile application.

### Security Best Practices

1. **Keep API keys secure**: Never include your Verified API key in client-side code or mobile apps.
2. **Short-lived session keys**: Session keys are meant to be short-lived. Generate a new key for each credential sharing session.
3. **Validate users**: Authenticate users on your server before requesting a session key for them.
4. **HTTPS only**: Always use HTTPS for communication between your app and your server.

## Troubleshooting

Common issues:

1. **Invalid Session Key**: Ensure your API key is correct and you're using the appropriate environment.
2. **WebView Not Loading**: Check network connectivity and verify the URL construction.
3. **No Events Received**: Verify the injected JavaScript is working properly and message event listeners are set up.

## Additional Resources

- [Verified Developer Documentation](https://docs.verified.inc)
- [React Native WebView Documentation](https://github.com/react-native-webview/react-native-webview)

## License

This project is licensed under the MIT License - see the LICENSE file for details.
