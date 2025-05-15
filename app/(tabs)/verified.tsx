import React, { useState, useEffect } from 'react';
import { StyleSheet, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import VerifiedWidget from '@/components/VerifiedWidget';
import DebugPanel from '@/components/DebugPanel';
import { useSessionKey, FeatureEnvEnum } from '@/hooks/useSessionKey';
import { EXPO_PUBLIC_VERIFIED_API_KEY } from '@env';

export default function VerifiedScreen() {
  // State management
  const [result, setResult] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [sessionStarted, setSessionStarted] = useState<boolean>(false);

  // Debug options state
  const [debugOptions, setDebugOptions] = useState<{
    environment: FeatureEnvEnum;
    phoneNumber: string;
    customUrl: string;
  }>({
    environment: FeatureEnvEnum.Primary,
    phoneNumber: '',
    customUrl: 'http://core-api.dev-verifiedinc.com/',
  });

  // API key is loaded from environment variables
  const apiKey = EXPO_PUBLIC_VERIFIED_API_KEY;
  // Use the session key hook with autoInitialize set to false
  const {
    sessionKey,
    sdkEnvironment,
    isLoading,
    error,
    refreshSessionKey,
    setPhoneNumber,
    setCustomUrl,
  } = useSessionKey({
    apiKey, // Using API key from environment variables
    environment: debugOptions.environment,
    phoneNumber: debugOptions.phoneNumber,
    customUrl: debugOptions.customUrl,
    autoInitialize: false,
  });

  /**
   * Handles the start button click from the debug panel
   * Sets up debug options and initiates session creation
   */
  const handleDebugStart = (values: {
    environment: FeatureEnvEnum;
    phoneNumber: string;
    customUrl: string;
  }) => {
    setDebugOptions(values);
    setPhoneNumber(values.phoneNumber);
    setCustomUrl(values.customUrl);
    setRetryCount(0);
    setIsRetrying(false);
    setSessionStarted(true);
    // After setting all values, refresh the session key
    setTimeout(refreshSessionKey, 0);
  };

  /**
   * Handles manual refresh of the session key
   * Resets retry count and refreshes the session
   */
  const handleRefresh = () => {
    setRetryCount(0);
    setIsRetrying(false);
    refreshSessionKey();
  };

  useEffect(() => {
    console.log(`customUrl changed to: ${debugOptions.customUrl}`);
  }, [debugOptions.customUrl]);

  /**
   * Gets the appropriate URL for the SDK based on the environment
   * Maps feature environments to their corresponding SDK environments
   */
  const getSdkUrl = () => {
    // Handle custom URL case
    if (debugOptions.environment === FeatureEnvEnum.Custom && debugOptions.customUrl) {
      return debugOptions.customUrl;
    }

    // For standard environments, we'll let the SDK handle the URLs
    // based on the environment passed to it
    return undefined;
  };

  /**
   * Maps the FeatureEnvEnum to appropriate SDK environment string
   * This ensures proper mapping between our environment types and SDK's expected values
   */
  const getProperSdkEnvironment = (): string => {
    switch (debugOptions.environment) {
      case FeatureEnvEnum.Local:
        return 'local';
      case FeatureEnvEnum.Dev:
        return 'dev';
      case FeatureEnvEnum.Staging:
        return 'staging';
      case FeatureEnvEnum.Sandbox:
        return 'sandbox';
      case FeatureEnvEnum.Production:
        return 'production';
      case FeatureEnvEnum.Custom:
        return 'custom';
      // Handle legacy values
      case FeatureEnvEnum.Primary:
        return 'local'; // Primary maps to local
      case FeatureEnvEnum.Secondary:
        return 'dev'; // Secondary maps to dev
      default:
        return 'local'; // Default to local
    }
  };

  /**
   * Auto-refresh effect that handles session key refresh on error
   * Implements retry logic with limits and delay
   */
  useEffect(() => {
    // Only attempt to retry if there's an error and we haven't exceeded retry limits
    if (error && retryCount < 3 && !isRetrying) {
      console.log(`Error detected (attempt ${retryCount + 1}/3):`, error.message);
      setIsRetrying(true);

      // Add a delay before retrying to prevent rapid consecutive calls
      const timer = setTimeout(() => {
        setRetryCount(prev => prev + 1);
        refreshSessionKey();
        setIsRetrying(false);
      }, 2000); // 2 second delay

      return () => clearTimeout(timer);
    }
  }, [error, retryCount, refreshSessionKey, isRetrying]);

  /**
   * Handles the result returned from the Verified SDK
   * Processes different result types and updates UI
   */
  const handleResult = (result: any) => {
    console.log('Verified result:', result);

    if (result.type === 'USER_SHARED_CREDENTIALS') {
      const message = `Credentials shared successfully!\nIdentity UUID: ${result.identityUuid}`;
      setResult(message);
      Alert.alert('Success', message);
    } else if (result.type === 'USER_OPTED_OUT') {
      const message = 'You opted out of sharing credentials';
      setResult(message);
      Alert.alert('Opted Out', message);
    }
  };

  /**
   * Handles errors returned from the Verified SDK
   * Maps error reasons to user-friendly messages
   */
  const handleError = (error: any) => {
    console.error('Verified error:', error);
    let errorMessage = 'An unknown error occurred';

    switch (error.reason) {
      case 'INVALID_SESSION_KEY':
        errorMessage = 'The session key is invalid';
        break;
      case 'SESSION_TIMEOUT':
        errorMessage = 'The session timed out';
        break;
      case 'SHARE_CREDENTIALS_ERROR':
        errorMessage = 'Error sharing credentials';
        break;
    }

    setResult(`Error: ${errorMessage}`);
    Alert.alert('Error', errorMessage);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 50 }}>
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          Verified 1-Click Integration
        </ThemedText>

        <ThemedText style={styles.description}>
          This screen demonstrates the integration of Verified's 1-Click service in a React Native
          app. The service allows users to securely share their credentials with just one click.
        </ThemedText>

        {/* Debug Panel */}
        <DebugPanel onStart={handleDebugStart} isLoading={isLoading} />
        {/* Only show status and SDK after session is started */}
        {sessionStarted && (
          <ThemedView style={styles.sessionContent}>
            {/* Status information */}
            <ThemedView style={styles.statusContainer}>
              <ThemedText type="subtitle">Status:</ThemedText>
              <ThemedText>
                {isLoading || isRetrying
                  ? 'Initializing Verified SDK...'
                  : error
                    ? `Error: ${error.message} ${retryCount >= 3 ? '(Retry limit reached)' : ''}`
                    : sessionKey
                      ? 'Session key generated successfully'
                      : 'Waiting for session key...'}
              </ThemedText>
              {error && retryCount >= 3 && (
                <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
                  <ThemedText style={styles.buttonText}>Retry</ThemedText>
                </TouchableOpacity>
              )}
            </ThemedView>

            {/* Display debug information */}
            <ThemedView style={styles.debugInfoContainer}>
              <ThemedText type="subtitle">Debug Information:</ThemedText>
              <ThemedText>Environment: {debugOptions.environment}</ThemedText>
              {debugOptions.environment === FeatureEnvEnum.Custom && (
                <ThemedText>Custom URL: {debugOptions.customUrl}</ThemedText>
              )}
              {debugOptions.phoneNumber && (
                <ThemedText>Phone Number: {debugOptions.phoneNumber}</ThemedText>
              )}
            </ThemedView>

            {/* Display the session key when available */}
            {sessionKey && (
              <ThemedView style={styles.sessionKeyContainer}>
                <ThemedText type="subtitle">Session Key:</ThemedText>
                <ThemedText style={styles.sessionKeyText} selectable={true}>
                  {sessionKey}
                </ThemedText>
              </ThemedView>
            )}

            {/* Verified SDK Component */}
            {sessionKey && (
              <ThemedView style={styles.sdkWrapper}>
                <ThemedText type="subtitle" style={styles.sdkTitle}>
                  Verified SDK:
                </ThemedText>
                <VerifiedWidget
                  sessionKey={sessionKey}
                  environment={getProperSdkEnvironment() as 'local' | 'dev' | 'staging' | 'sandbox' | 'production' | 'custom'}
                  customUrl={getSdkUrl()}
                  onResult={handleResult}
                  onError={handleError}
                  isLoading={isLoading}
                  error={error}
                  style={styles.verifiedContainer}
                />
              </ThemedView>
            )}

            {result && (
              <ThemedView style={styles.resultContainer}>
                <ThemedText type="subtitle">Result:</ThemedText>
                <ThemedText>{result}</ThemedText>
              </ThemedView>
            )}
          </ThemedView>
        )}

        <ThemedText style={styles.note}>
          Note: Configure your debug options and press Start Session to begin.
        </ThemedText>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  sessionContent: {
    width: '100%',
  },
  sdkWrapper: {
    marginBottom: 24,
  },
  sdkTitle: {
    marginBottom: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    marginBottom: 24,
    textAlign: 'center',
  },
  statusContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  debugInfoContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbdefb',
  },
  sessionKeyContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c8e6c9',
  },
  sessionKeyText: {
    fontFamily: 'monospace',
    fontSize: 14,
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f1f8e9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  retryButton: {
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 4,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  verifiedContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 24,
    overflow: 'hidden',
    height: 350, // Set reasonable height for SDK
  },
  resultContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  note: {
    marginTop: 24,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
