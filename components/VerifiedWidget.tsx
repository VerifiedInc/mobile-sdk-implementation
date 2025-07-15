/**
 * VerifiedWidget - A React Native component that integrates with Verified's 1-Click service
 * through a WebView. It handles session management, resizing, and communication with the
 * Verified SDK.
 */
import { SdkResult } from "@verifiedinc-public/client-sdk";
import React, {
  Component,
  forwardRef,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";

// Error Boundary for WebView
interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("WebView Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>
            Error: {this.state.error.message || "Something went wrong"}
          </Text>
        </View>
      );
    }
    return this.props.children;
  }
}

// Service URLs for different environments
// These are the trusted origins for the WebView to communicate with
export const VERIFIED_ORIGINS = {
  primary: "https://1-click.verified.inc",
  secondary: "https://1-click.sandbox-verifiedinc.com",
  custom: "",
};

const EVENT_SOURCE = "Verified.Client@1.3.0";

const EVENT_TYPES = {
  VIEWPORT_READY: "VERIFIED_CLIENT_SDK_VIEWPORT_READY",
  VIEWPORT_RESIZE: "VERIFIED_CLIENT_SDK_VIEWPORT_RESIZE",
  USER_OPTED_OUT: "VERIFIED_CLIENT_SDK_USER_OPTED_OUT",
  NO_CREDENTIALS_FOUND: "VERIFIED_CLIENT_SDK_NO_CREDENTIALS_FOUND",
  RISK_SCORE_TOO_HIGH: "VERIFIED_CLIENT_SDK_RISK_SCORE_TOO_HIGH",
  MAX_INPUT_ATTEMPTS_EXCEEDED:
    "VERIFIED_CLIENT_SDK_MAX_INPUT_ATTEMPTS_EXCEEDED",
  MAX_VERIFICATION_CODE_ATTEMPTS_EXCEEDED:
    "VERIFIED_CLIENT_SDK_MAX_VERIFICATION_CODE_ATTEMPTS_EXCEEDED",
  FORM_SUBMISSION: "VERIFIED_CLIENT_SDK_FORM_SUBMISSION",
  FORM_SUBMISSION_ERROR: "VERIFIED_CLIENT_SDK_FORM_SUBMISSION_ERROR",
  INVALID_SESSION_KEY: "VERIFIED_CLIENT_SDK_INVALID_SESSION_KEY",
  SESSION_TIMEOUT: "VERIFIED_CLIENT_SDK_SESSION_TIMEOUT",
};

const RESULT_TYPES = {
  USER_SHARED_CREDENTIALS: "USER_SHARED_CREDENTIALS",
  USER_OPTED_OUT: "USER_OPTED_OUT",
  NO_CREDENTIALS_FOUND: "NO_CREDENTIALS_FOUND",
  RISK_SCORE_TOO_HIGH: "RISK_SCORE_TOO_HIGH",
  MAX_INPUT_ATTEMPTS_EXCEEDED: "MAX_INPUT_ATTEMPTS_EXCEEDED",
  MAX_VERIFICATION_CODE_ATTEMPTS_EXCEEDED:
    "MAX_VERIFICATION_CODE_ATTEMPTS_EXCEEDED",
} as const;

const ERROR_REASONS = {
  SESSION_TIMEOUT: "SESSION_TIMEOUT",
  INVALID_SESSION_KEY: "INVALID_SESSION_KEY",
  SHARE_CREDENTIALS_ERROR: "SHARE_CREDENTIALS_ERROR",
};

// Define the props interface
interface VerifiedWidgetProps {
  sessionKey?: string;
  environment?: "primary" | "secondary" | "custom";
  customUrl?: string; // Add customUrl prop
  onResult?: (result: SdkResult) => void;
  onError?: (error: any) => void;
  style?: any;
  isLoading?: boolean;
  error?: Error | null;
}

// Default container height in pixels
// This matches the web SDK's minimum height requirement to prevent layout shifts
const DEFAULT_CONTAINER_HEIGHT = 326;

const VerifiedWidget = forwardRef<WebView, VerifiedWidgetProps>(
  function VerifiedWidget(
    {
      sessionKey,
      environment = "primary",
      customUrl,
      onResult,
      onError,
      style,
      isLoading = false,
      error = null,
    },
    ref
  ) {
    // Use refs for height management to avoid re-renders
    const webViewContainerRef = useRef<View>(null);
    const [loading, setLoading] = useState(true);
    // Keep initial height in state for first render, but don't update it later
    const [initialHeight] = useState(DEFAULT_CONTAINER_HEIGHT);
    // Use a ref to track current height without causing re-renders
    const heightRef = useRef(DEFAULT_CONTAINER_HEIGHT);

    // Build the URL for the Verified service
    let origin;

    // Use customUrl when environment is 'custom' or when customUrl is provided
    if (environment === "custom" && customUrl) {
      // Strip any trailing slashes from customUrl
      origin = customUrl.replace(/\/$/, "");
    } else {
      origin = VERIFIED_ORIGINS[environment] || VERIFIED_ORIGINS.primary;
    }

    console.log("Environment:", environment);
    console.log("Origin:", origin);
    console.log("Custom URL:", customUrl);

    // Always log values for debugging purposes
    console.log("SessionKey available:", !!sessionKey);

    // Construct the URL if possible, even with incomplete data for debugging
    let urlString = "";
    try {
      if (origin) {
        const url = new URL(`${origin}/sdk/client`);
        if (sessionKey) {
          url.searchParams.append("sessionKey", sessionKey);
        } else {
          console.log("Warning: No session key provided");
        }
        urlString = url.toString();
        console.log("SDK URL:", urlString);
      } else {
        console.log("Error: No valid origin to build URL");
      }
    } catch (e) {
      console.error("Error building URL:", e);
    }

    // Log validation state
    if (!sessionKey || !origin) {
      console.log(
        "Missing required props:",
        !sessionKey ? "sessionKey" : "valid origin"
      );
    }

    // This script will be injected into the WebView to handle communication
    const injectedJavaScript = `
    (function() {
      // Set up message listener to communicate with React Native
      window.addEventListener('message', function(event) {
        // Validate the source
        if (event.data && event.data.source === '${EVENT_SOURCE}') {
          // Post the message back to React Native
          window.ReactNativeWebView.postMessage(JSON.stringify(event.data));
        }
      });
      
      // Notify that the script has been injected
      true;
    })();
  `;

    // Process messages received from the Verified SDK WebView
    // These include events like session validation, viewport resizing, and verification results
    const handleMessage = (event: any) => {
      try {
        const message = JSON.parse(event.nativeEvent.data);

        if (message.source !== EVENT_SOURCE) {
          return;
        }

        const data = {
          identityUuid: message.data?.identityUuid,
          redirectUrl: message.data?.redirectUrl,
          birthDate: message.data?.birthDate,
          birthDateMismatched: message.data?.birthDateMismatched,
          phone: message.data?.phone,
          ssn4: message.data?.ssn4,
          ssn4Mismatched: message.data?.ssn4Mismatched,
          step: message.data?.step,
        };

        // Handle different event types
        switch (message.type) {
          case EVENT_TYPES.FORM_SUBMISSION:
            onResult &&
              onResult({
                type: RESULT_TYPES.USER_SHARED_CREDENTIALS,
                ...data,
              });
            break;

          case EVENT_TYPES.USER_OPTED_OUT:
            onResult?.({
              type: RESULT_TYPES.USER_OPTED_OUT,
              ...data,
            });
            break;
          case EVENT_TYPES.RISK_SCORE_TOO_HIGH:
            onResult?.({
              type: RESULT_TYPES.RISK_SCORE_TOO_HIGH,
              ...data,
            });
            break;
          case EVENT_TYPES.MAX_VERIFICATION_CODE_ATTEMPTS_EXCEEDED:
            onResult?.({
              type: RESULT_TYPES.MAX_VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
              ...data,
            });
            break;
          case EVENT_TYPES.MAX_INPUT_ATTEMPTS_EXCEEDED:
            onResult?.({
              type: RESULT_TYPES.MAX_INPUT_ATTEMPTS_EXCEEDED,
              ...data,
            });
            break;
          case EVENT_TYPES.NO_CREDENTIALS_FOUND:
            onResult?.({
              type: RESULT_TYPES.NO_CREDENTIALS_FOUND,
              ...data,
            });
            break;

          case EVENT_TYPES.FORM_SUBMISSION_ERROR:
            onError &&
              onError({ reason: ERROR_REASONS.SHARE_CREDENTIALS_ERROR });
            break;

          case EVENT_TYPES.INVALID_SESSION_KEY:
            onError && onError({ reason: ERROR_REASONS.INVALID_SESSION_KEY });
            break;

          case EVENT_TYPES.SESSION_TIMEOUT:
            onError && onError({ reason: ERROR_REASONS.SESSION_TIMEOUT });
            break;

          // Handle viewport events if needed
          case EVENT_TYPES.VIEWPORT_READY:
          case EVENT_TYPES.VIEWPORT_RESIZE:
            console.log("Viewport event:", message.type, message.data);
            const newHeight = message.data?.height;
            if (newHeight) {
              onViewportResize && onViewportResize(newHeight);
            }
            break;
        }
      } catch (error) {
        console.error("Error parsing message from WebView:", error);
      }
    };

    // Handle viewport resize messages from the WebView
    const onViewportResize = (height: number) => {
      console.log("Viewport height changed to:", height);
      if (height && height > 0 && webViewContainerRef.current) {
        // Update height ref
        heightRef.current = height;
        // Update the container style directly without re-rendering the component
        webViewContainerRef.current.setNativeProps({
          style: { height },
        });
      }
    };

    // Handle WebView load end
    const handleLoadEnd = () => {
      setLoading(false);
    };

    // Define all hooks first, before any conditional returns
    // This ensures hooks are always called in the same order
    useEffect(() => {
      let mounted = true;
      const validateSession = () => {
        if (!mounted) return;

        console.log("VerifiedWidget useEffect", sessionKey, error);
        if (!sessionKey || typeof sessionKey !== "string") {
          console.error("Invalid session key:", sessionKey);
          onError && onError({ reason: ERROR_REASONS.INVALID_SESSION_KEY });
        }

        if (error) {
          console.error("Error:", error);
          onError && onError({ reason: ERROR_REASONS.INVALID_SESSION_KEY });
        }
      };

      validateSession();

      return () => {
        mounted = false;
        // No need to manually cleanup ref as it will be handled by React
      };
    }, [sessionKey, error, onError]);

    // Now handle conditional rendering after all hooks are defined
    // Handle loading state
    if (isLoading) {
      return (
        <View style={[styles.container, styles.loadingContainer, style]}>
          <ActivityIndicator size="large" color="#0000ff" />
          <Text style={styles.loadingText}>Initializing Verified SDK...</Text>
        </View>
      );
    }

    // Handle error state
    if (error) {
      return (
        <View style={[styles.container, styles.errorContainer, style]}>
          <Text style={styles.errorText}>Error: {error.message}</Text>
        </View>
      );
    }

    // Return early if no session key is provided
    if (
      !sessionKey ||
      typeof sessionKey !== "string" ||
      sessionKey.trim() === "" ||
      !urlString.includes("sessionKey=")
    ) {
      return (
        <View style={[styles.container, styles.errorContainer, style]}>
          <Text style={styles.errorText}>Error: Invalid session key</Text>
        </View>
      );
    }

    // Set user agent based on platform
    const userAgent = Platform.select({
      ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
      android:
        "Mozilla/5.0 (Linux; Android 10; Android SDK built for x86) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36",
      default: undefined,
    });

    // Validate URL before rendering WebView
    if (!urlString || !urlString.startsWith("http")) {
      return (
        <View style={[styles.container, styles.errorContainer, style]}>
          <Text style={styles.errorText}>Error: Invalid URL configuration</Text>
        </View>
      );
    }

    return (
      <View
        ref={webViewContainerRef}
        style={[styles.container, { height: heightRef.current }, style]}
      >
        <ErrorBoundary>
          <WebView
            ref={ref}
            source={{ uri: urlString }}
            style={styles.webview}
            originWhitelist={["*"]}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            injectedJavaScript={injectedJavaScript}
            onMessage={handleMessage}
            onLoadEnd={handleLoadEnd}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn("WebView error:", nativeEvent);
              onError &&
                onError({ reason: "WEBVIEW_LOAD_ERROR", details: nativeEvent });
            }}
            onHttpError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn("WebView HTTP error:", nativeEvent);
              onError &&
                onError({ reason: "WEBVIEW_HTTP_ERROR", details: nativeEvent });
            }}
            userAgent={userAgent}
            // Security settings
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={true}
            // iOS specific props
            allowsBackForwardNavigationGestures={false}
            // Android specific props
            allowFileAccess={false}
            allowUniversalAccessFromFileURLs={false}
            allowFileAccessFromFileURLs={false}
            // Prevent navigation away from the Verified service
            onShouldStartLoadWithRequest={(request) => {
              try {
                // Allow the initial load and same-origin navigation
                const requestUrl = new URL(request.url);
                return (
                  requestUrl.origin === origin || request.url === urlString
                );
              } catch (error) {
                console.error("Error parsing URL:", error);
                return false;
              }
            }}
            webviewDebuggingEnabled={true}
          />
        </ErrorBoundary>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 396, // Maximum width as in the web SDK
    alignSelf: "center",
    position: "relative",
    backgroundColor: "white",
    borderRadius: 8,
    overflow: "hidden",
    marginVertical: 16,
  },
  webview: {
    flex: 1,
    backgroundColor: "white",
  },
  loadingContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
    zIndex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#666",
  },
  errorContainer: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffebee",
  },
  errorText: {
    color: "#d32f2f",
    textAlign: "center",
    padding: 16,
    fontSize: 14,
  },
});

export default VerifiedWidget;
