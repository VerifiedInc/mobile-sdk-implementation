import { useCallback, useEffect, useState } from 'react';

export enum FeatureEnvEnum {
  Local = 'local',
  Dev = 'dev',
  Staging = 'staging',
  Sandbox = 'sandbox',
  Production = 'production',
  Custom = 'custom',
  // Keep backward compatibility
  Primary = 'primary',
  Secondary = 'secondary',
}

const DEFAULT_API_URLS = {
  [FeatureEnvEnum.Local]: 'http://localhost:3010',
  [FeatureEnvEnum.Dev]: 'https://core-api.dev-verifiedinc.com/v2',
  [FeatureEnvEnum.Staging]: 'https://core-api.staging-verifiedinc.com/v2',
  [FeatureEnvEnum.Sandbox]: 'https://core-api.sandbox-verifiedinc.com/v2',
  [FeatureEnvEnum.Production]: 'https://api.verified.inc',
  [FeatureEnvEnum.Custom]: '',
  // Keep backward compatibility
  [FeatureEnvEnum.Primary]: 'https://core-api.sandbox-verifiedinc.com/v2',
  [FeatureEnvEnum.Secondary]: 'https://core-api.sandbox-verifiedinc.com/v2',
};

const DEFAULT_SDK_ENVIRONMENTS = {
  [FeatureEnvEnum.Local]: 'local',
  [FeatureEnvEnum.Dev]: 'dev',
  [FeatureEnvEnum.Staging]: 'staging',
  [FeatureEnvEnum.Sandbox]: 'sandbox',
  [FeatureEnvEnum.Production]: 'production',
  [FeatureEnvEnum.Custom]: 'custom',
  // Keep backward compatibility
  [FeatureEnvEnum.Primary]: 'local',
  [FeatureEnvEnum.Secondary]: 'dev',
};

const getBaseUrl = (environment: FeatureEnvEnum, customUrl?: string): string => {
  if (environment === FeatureEnvEnum.Custom && customUrl) {
    return customUrl;
  }
  return DEFAULT_API_URLS[environment] || DEFAULT_API_URLS[FeatureEnvEnum.Primary];
};

export async function getSessionKey(
  apiKey: string,
  environment: FeatureEnvEnum = FeatureEnvEnum.Primary,
  phoneNumber?: string,
  customUrl?: string
): Promise<string | undefined> {
  const headers = {
    Authorization: apiKey,
    'Content-Type': 'application/json',
  };

  const payload: Record<string, any> = {};
  if (phoneNumber) {
    payload.phoneNumber = phoneNumber;
  }

  try {
    console.log(`Fetching session key from ${getBaseUrl(environment, customUrl)}/client/1-click`);

    console.log(`Headers: ${JSON.stringify(headers)}`);
    const response = await fetch(`${getBaseUrl(environment, customUrl)}/client/1-click`, {
      method: 'POST',
      headers,
      body: phoneNumber ? JSON.stringify(payload) : undefined,
    });

    console.log('Response:', response);

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.sessionKey) {
      console.error('Failed to retrieve session key: ' + JSON.stringify(result));
      return undefined;
    }

    return result.sessionKey;
  } catch (e) {
    console.error(
      `Session key request failed. Error: ${e instanceof Error ? e.message : JSON.stringify(e)}`
    );
    return undefined;
  }
}

interface UseSessionKeyProps {
  apiKey?: string;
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
  apiKey,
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
  const [phoneNumber, setPhoneNumber] = useState<string | undefined>(initialPhoneNumber);
  const [customUrl, setCustomUrl] = useState<string | undefined>(initialCustomUrl);

  const refreshSessionKey = useCallback(async () => {
    if (!apiKey) {
      setError(new Error('API Key is required'));
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const newSessionKey = await getSessionKey(apiKey, environment, phoneNumber, customUrl);

      if (newSessionKey) {
        setSessionKey(newSessionKey);
        const sdkEnv =
          environment === FeatureEnvEnum.Custom ? 'local' : DEFAULT_SDK_ENVIRONMENTS[environment];
        setSdkEnvironment(sdkEnv);
      } else {
        throw new Error('Failed to generate session key');
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate session key'));
      setSessionKey(undefined);
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, environment, phoneNumber, customUrl]);

  // Update SDK environment when environment changes
  useEffect(() => {
    const sdkEnv =
      environment === FeatureEnvEnum.Custom ? 'local' : DEFAULT_SDK_ENVIRONMENTS[environment];
    setSdkEnvironment(sdkEnv);
  }, [environment]);

  useEffect(() => {
    if (apiKey && autoInitialize) {
      refreshSessionKey();
    }
  }, [apiKey, refreshSessionKey, autoInitialize]);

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
