import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
// Using simple TouchableOpacity-based dropdown instead of Picker
import { FeatureEnvEnum } from '@/hooks/useSessionKey';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';

interface DebugPanelProps {
  onStart: (values: {
    environment: FeatureEnvEnum;
    phoneNumber: string;
    customUrl: string;
  }) => void;
  isLoading: boolean;
}

export default function DebugPanel({ onStart, isLoading }: DebugPanelProps) {
  const [environment, setEnvironment] = useState<FeatureEnvEnum>(FeatureEnvEnum.Local);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [customUrl, setCustomUrl] = useState<string>('http://localhost:3010');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [showOptions, setShowOptions] = useState<boolean>(false);

  const handleStart = () => {
    onStart({
      environment,
      phoneNumber,
      customUrl,
    });
  };

  const getEnvironmentLabel = (env: FeatureEnvEnum): string => {
    switch (env) {
      case FeatureEnvEnum.Local:
        return 'Local (localhost:3070)';
      case FeatureEnvEnum.Dev:
        return 'Dev (dev-verifiedinc)';
      case FeatureEnvEnum.Staging:
        return 'Staging (staging-verifiedinc)';
      case FeatureEnvEnum.Sandbox:
        return 'Sandbox (sandbox-verifiedinc)';
      case FeatureEnvEnum.Production:
        return 'Production (verified.inc)';
      case FeatureEnvEnum.Custom:
        return 'Custom URL';
      // Keep backward compatibility
      case FeatureEnvEnum.Primary:
        return 'Primary (localhost - Legacy)';
      case FeatureEnvEnum.Secondary:
        return 'Secondary (dev - Legacy)';
      default:
        return 'Select Environment';
    }
  };

  const togglePanel = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ width: '100%' }}
      keyboardVerticalOffset={100}
    >
      <ThemedView style={styles.container}>
        <TouchableOpacity style={styles.toggleHeader} onPress={togglePanel} activeOpacity={0.7}>
          <ThemedText type="subtitle">Debug Panel {isExpanded ? '▼' : '▶'}</ThemedText>
        </TouchableOpacity>

        {isExpanded && (
          <ScrollView style={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <ThemedView style={styles.formGroup}>
              <ThemedText>Environment</ThemedText>
              <View style={styles.selectContainer}>
                <TouchableOpacity
                  style={styles.selectButton}
                  onPress={() => setShowOptions(!showOptions)}
                >
                  <ThemedText>{getEnvironmentLabel(environment)}</ThemedText>
                  <Text style={styles.dropdownArrow}>▼</Text>
                </TouchableOpacity>
                {showOptions && (
                  <View style={styles.optionsContainer}>
                    <ScrollView style={styles.optionsScrollView} nestedScrollEnabled={true}>
                      {[
                        FeatureEnvEnum.Local,
                        FeatureEnvEnum.Dev,
                        FeatureEnvEnum.Staging,
                        FeatureEnvEnum.Sandbox,
                        FeatureEnvEnum.Production,
                      ].map(env => (
                        <TouchableOpacity
                          key={env}
                          style={[styles.optionItem, environment === env && styles.selectedItem]}
                          onPress={() => {
                            setEnvironment(env);
                            setShowOptions(false);
                          }}
                        >
                          <ThemedText style={environment === env ? styles.selectedItemText : null}>
                            {getEnvironmentLabel(env)}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            </ThemedView>

            {environment === FeatureEnvEnum.Custom && (
              <ThemedView style={styles.formGroup}>
                <ThemedText>Custom URL</ThemedText>
                <TextInput
                  style={styles.input}
                  value={customUrl}
                  onChangeText={setCustomUrl}
                  placeholder="https://api.example.com"
                />
              </ThemedView>
            )}

            <ThemedView style={styles.formGroup}>
              <ThemedText>Phone Number</ThemedText>
              <TextInput
                style={styles.input}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholder="+1234567890"
                keyboardType="phone-pad"
              />
            </ThemedView>

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleStart}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>{isLoading ? 'Starting...' : 'Start Session'}</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    zIndex: 1,
  },
  toggleHeader: {
    padding: 10,
    backgroundColor: '#f0f0f0',
  },
  scrollContent: {
    minHeight: 350,
  },
  formGroup: {
    padding: 10,
    marginBottom: 10,
  },
  selectContainer: {
    marginTop: 5,
    position: 'relative',
    zIndex: 2,
  },
  selectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 40,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#666',
  },
  optionsContainer: {
    position: 'absolute',
    top: 42,
    left: 0,
    right: 0,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    backgroundColor: '#fff',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 3,
  },
  optionsScrollView: {
    maxHeight: 300, // Increased from 200px to 300px
  },
  optionItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectedItem: {
    backgroundColor: '#e3f2fd',
  },
  selectedItemText: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    marginTop: 5,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 4,
    alignItems: 'center',
    margin: 10,
  },
  buttonDisabled: {
    backgroundColor: '#9E9E9E',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});
