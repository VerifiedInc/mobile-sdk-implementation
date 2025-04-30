import React, { useState, useEffect } from 'react';
import { StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import VerifiedSdk from '@/components/VerifiedSdk';
import { useSessionKey, FeatureEnvEnum } from '@/hooks/useSessionKey';

export default function VerifiedScreen() {
  const [result, setResult] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  
  // API key is directly used without user input
  const apiKey = '4m4LZxmVzqjFe5VrCDul433Lac634wX861+i1fso5FI=';
  
  // Use the session key hook
  const {
    sessionKey,
    sdkEnvironment,
    isLoading,
    error,
    refreshSessionKey
  } = useSessionKey({
    apiKey,
    environment: FeatureEnvEnum.Primary
  });
  
  // Handle manual refresh
  const handleRefresh = () => {
    setRetryCount(0);
    setIsRetrying(false);
    refreshSessionKey();
  };
  
  // Auto-refresh the session key if there's an error, with retry limits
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
  
  // Handle the result from Verified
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
  
  // Handle errors from Verified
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
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Verified 1-Click Integration
      </ThemedText>
      
      <ThemedText style={styles.description}>
        This screen demonstrates the integration of Verified's 1-Click service in a React Native app.
        The service allows users to securely share their credentials with just one click.
      </ThemedText>
      
      {/* Status information */}
      <ThemedView style={styles.statusContainer}>
        <ThemedText type="subtitle">Status:</ThemedText>
        <ThemedText>
          {isLoading || isRetrying ? 'Initializing Verified SDK...' : 
           error ? `Error: ${error.message} ${retryCount >= 3 ? '(Retry limit reached)' : ''}` : 
           sessionKey ? 'Session key generated successfully' : 
           'Waiting for session key...'}
        </ThemedText>
        
        {error && retryCount >= 3 && (
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={handleRefresh}
          >
            <ThemedText style={styles.buttonText}>Retry</ThemedText>
          </TouchableOpacity>
        )}
      </ThemedView>
      
      {/* Display the session key when available */}
      {sessionKey && (
        <ThemedView style={styles.sessionKeyContainer}>
          <ThemedText type="subtitle">Session Key:</ThemedText>
          <ThemedText style={styles.sessionKeyText} selectable={true}>{sessionKey}</ThemedText>
        </ThemedView>
      )}

      {/* Verified SDK Component */}
      <VerifiedSdk
        sessionKey={sessionKey}
        environment={sdkEnvironment as any}
        onResult={handleResult}
        onError={handleError}
        isLoading={isLoading}
        error={error}
        style={styles.verifiedContainer}
      />
      
      {result && (
        <ThemedView style={styles.resultContainer}>
          <ThemedText type="subtitle">Result:</ThemedText>
          <ThemedText>{result}</ThemedText>
        </ThemedView>
      )}
      
      <ThemedText style={styles.note}>
        Note: The session key is generated automatically through a secure API call to Verified's servers.
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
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
    borderColor: '#eee',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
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
