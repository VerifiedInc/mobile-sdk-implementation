import React, { useState } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Text, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { Picker } from '@react-native-picker/picker';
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
  const [environment, setEnvironment] = useState<FeatureEnvEnum>(FeatureEnvEnum.Primary);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [customUrl, setCustomUrl] = useState<string>('http://localhost:3010');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [pickerVisible, setPickerVisible] = useState<boolean>(false);

  const handleStart = () => {
    setPickerVisible(false);
    onStart({
      environment,
      phoneNumber,
      customUrl,
    });
  };

  const getEnvironmentLabel = (env: FeatureEnvEnum): string => {
    switch(env) {
      case FeatureEnvEnum.Primary: return 'Primary (localhost)';
      case FeatureEnvEnum.Secondary: return 'Secondary (localhost)';
      case FeatureEnvEnum.Custom: return 'Custom URL';
      default: return 'Select Environment';
    }
  };

  const togglePanel = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ width: '100%' }}
      keyboardVerticalOffset={100}
    >
      <ThemedView style={styles.container}>
        <TouchableOpacity
          style={styles.toggleHeader}
          onPress={togglePanel}
          activeOpacity={0.7}
        >
          <ThemedText type="subtitle">Debug Panel {isExpanded ? '▼' : '▶'}</ThemedText>
        </TouchableOpacity>

        {isExpanded && (
          <ScrollView style={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <ThemedView style={styles.formGroup}>
              <ThemedText>Environment</ThemedText>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setPickerVisible(!pickerVisible)}
              >
                <ThemedText>{getEnvironmentLabel(environment)}</ThemedText>
              </TouchableOpacity>

              {pickerVisible && (
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={environment}
                    onValueChange={(value) => {
                      setEnvironment(value as FeatureEnvEnum);
                      setPickerVisible(false);
                    }}
                    style={styles.picker}
                  >
                    <Picker.Item label="Primary (localhost)" value={FeatureEnvEnum.Primary} />
                    <Picker.Item label="Secondary (localhost)" value={FeatureEnvEnum.Secondary} />
                    <Picker.Item label="Custom URL" value={FeatureEnvEnum.Custom} />
                  </Picker>
                </View>
              )}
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
              <Text style={styles.buttonText}>
                {isLoading ? 'Starting...' : 'Start Session'}
              </Text>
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
    maxHeight: 300,
  },
  formGroup: {
    padding: 10,
    marginBottom: 10,
  },
  pickerContainer: {
    marginTop: 5,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    backgroundColor: '#fff',
    zIndex: 999,
    elevation: 3,
    position: 'absolute',
    width: '100%',
    top: 75,
  },
  picker: {
    height: 150,
  },
  pickerButton: {
    marginTop: 5,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    backgroundColor: '#fff',
    height: 40,
    justifyContent: 'center',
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
