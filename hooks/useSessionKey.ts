/**
 * useSessionKey Hook - Manages session key generation and state for the Verified 1-Click service.
 * This hook handles the communication with Verified's API to create and manage verification sessions.
 */
import { useCallback, useEffect, useState } from "react";

// Available environments for the Verified service
export enum FeatureEnvEnum {
  Custom = "custom",
  // Keep backward compatibility
  Primary = "primary",
  Secondary = "secondary",
}

// API endpoints for different environments
// These are used to generate session keys for verification
const DEFAULT_API_URLS = {
  [FeatureEnvEnum.Custom]: "",
  // Keep backward compatibility
  [FeatureEnvEnum.Primary]: "https://core-api.verified.inc/v2",
  [FeatureEnvEnum.Secondary]: "https://core-api.sandbox-verifiedinc.com/v2",
};

// Mapping between our environment enum and SDK environment strings
// This ensures proper environment selection in the SDK
const DEFAULT_SDK_ENVIRONMENTS = {
  [FeatureEnvEnum.Custom]: "custom",
  // Keep backward compatibility
  [FeatureEnvEnum.Primary]: "local",
  [FeatureEnvEnum.Secondary]: "dev",
};

const getBaseUrl = (
  environment: FeatureEnvEnum,
  customUrl?: string
): string => {
  if (environment === FeatureEnvEnum.Custom && customUrl) {
    return customUrl;
  }
  return (
    DEFAULT_API_URLS[environment] || DEFAULT_API_URLS[FeatureEnvEnum.Primary]
  );
};

/**
 * Generates a session key by making an authenticated request to Verified's API
 * @param environment - Target environment for the session
 * @param phoneNumber - Optional phone number for pre-filling the verification form
 * @param customUrl - Optional custom API URL for development/testing
 */
export async function getSessionKey(
  environment: FeatureEnvEnum = FeatureEnvEnum.Primary,
  phoneNumber?: string,
  customUrl?: string
): Promise<string | undefined> {
  const headers = {
    // API key from environment variables.
    // This is for demo purposes only and it should not be defined as environment variable in production.
    Authorization: process.env.EXPO_PUBLIC_VERIFIED_API_KEY,
    "Content-Type": "application/json",
  };

  const payload: Record<string, any> = {};
  if (phoneNumber) {
    payload.phoneNumber = phoneNumber;
  }

  try {
    console.log(
      `Fetching session key from ${getBaseUrl(
        environment,
        customUrl
      )}/client/1-click`
    );

    console.log(`Headers: ${JSON.stringify(headers)}`);
    const response = await fetch(
      `${getBaseUrl(environment, customUrl)}/client/1-click`,
      {
        method: "POST",
        headers,
        body: phoneNumber ? JSON.stringify(payload) : undefined,
      }
    );

    console.log("Response:", response);

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.sessionKey) {
      console.error(
        "Failed to retrieve session key: " + JSON.stringify(result)
      );
      return undefined;
    }

    return result.sessionKey;
  } catch (e) {
    console.error(
      `Session key request failed. Error: ${
        e instanceof Error ? e.message : JSON.stringify(e)
      }`
    );
    return undefined;
  }
}

interface UseSessionKeyProps {
  environment?: FeatureEnvEnum;
  phoneNumber?: string;
  customUrl?: string;
  autoInitialize?: boolean;
}

interface UseSessionKeyResult {
  sessionKey: string | undefined;
  sdkEnvironment: string;
  isLoading: boolean;
  error: Error | null;
  refreshSessionKey: () => Promise<void>;
  setCustomUrl: (url: string) => void;
  setPhoneNumber: (phone: string) => void;
}

export const useSessionKey = ({
  environment = FeatureEnvEnum.Primary,
  phoneNumber: initialPhoneNumber,
  customUrl: initialCustomUrl,
  autoInitialize = true,
}: UseSessionKeyProps): UseSessionKeyResult => {
  const [sessionKey, setSessionKey] = useState<string | undefined>(undefined);
  const [sdkEnvironment, setSdkEnvironment] = useState<string>(
    DEFAULT_SDK_ENVIRONMENTS[environment]
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string | undefined>(
    initialPhoneNumber
  );
  const [customUrl, setCustomUrl] = useState<string | undefined>(
    initialCustomUrl
  );

  const refreshSessionKey = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const newSessionKey = await getSessionKey(
        environment,
        phoneNumber,
        customUrl
      );

      if (newSessionKey) {
        setSessionKey(newSessionKey);
        const sdkEnv =
          environment === FeatureEnvEnum.Custom
            ? "local"
            : DEFAULT_SDK_ENVIRONMENTS[environment];
        setSdkEnvironment(sdkEnv);
      } else {
        throw new Error("Failed to generate session key");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to generate session key")
      );
      setSessionKey(undefined);
    } finally {
      setIsLoading(false);
    }
  }, [environment, phoneNumber, customUrl]);

  // Update SDK environment when environment changes
  useEffect(() => {
    const sdkEnv =
      environment === FeatureEnvEnum.Custom
        ? "local"
        : DEFAULT_SDK_ENVIRONMENTS[environment];
    setSdkEnvironment(sdkEnv);
  }, [environment]);

  useEffect(() => {
    if (autoInitialize) {
      refreshSessionKey();
    }
  }, [refreshSessionKey, autoInitialize]);

  return {
    sessionKey,
    sdkEnvironment,
    isLoading,
    error,
    refreshSessionKey,
    setCustomUrl,
    setPhoneNumber,
  };
};
