import { useState, useCallback, useEffect } from 'react';

export enum FeatureEnvEnum {
  Primary = 'primary',
  Secondary = 'secondary',
}

const API_URLS = {
  [FeatureEnvEnum.Primary]: 'http://localhost:3010',
  [FeatureEnvEnum.Secondary]: 'http://localhost:3010',
  // Production endpoints (commented out for local development)
  // [FeatureEnvEnum.Primary]: 'https://api.verified.inc',
  // [FeatureEnvEnum.Secondary]: 'https://api.sandbox-verifiedinc.com',
};

const SDK_ENVIRONMENTS = {
  [FeatureEnvEnum.Primary]: 'local',
  [FeatureEnvEnum.Secondary]: 'local',
};

const getBaseUrl = (environment: FeatureEnvEnum): string => {
  return API_URLS[environment] || API_URLS[FeatureEnvEnum.Primary];
};

export async function getSessionKey(
  apiKey: string,
  environment: FeatureEnvEnum = FeatureEnvEnum.Primary,
): Promise<string | undefined> {
  const headers = {
    Authorization: apiKey,
    'Content-Type': 'application/json',
  };

  try {
    const response = await fetch(`${getBaseUrl(environment)}/client/1-click`, {
      method: 'POST',
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.sessionKey) {
      console.error(
        'Failed to retrieve session key: ' + JSON.stringify(result),
      );
      return undefined;
    }

    return result.sessionKey;
  } catch (e) {
    console.error(`Session key request failed. Error: ${e instanceof Error ? e.message : JSON.stringify(e)}`);
    return undefined;
  }
}

interface UseSessionKeyProps {
  apiKey?: string;
  environment?: FeatureEnvEnum;
}

interface UseSessionKeyResult {
  sessionKey: string | undefined;
  sdkEnvironment: string;
  isLoading: boolean;
  error: Error | null;
  refreshSessionKey: () => Promise<void>;
}

export const useSessionKey = ({
  apiKey,
  environment = FeatureEnvEnum.Primary,
}: UseSessionKeyProps): UseSessionKeyResult => {
  const [sessionKey, setSessionKey] = useState<string | undefined>(undefined);
  const [sdkEnvironment, setSdkEnvironment] = useState<string>(SDK_ENVIRONMENTS[environment]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const refreshSessionKey = useCallback(async () => {
    if (!apiKey) {
      setError(new Error('API Key is required'));
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const newSessionKey = await getSessionKey(apiKey, environment);

      if (newSessionKey) {
        setSessionKey(newSessionKey);
        setSdkEnvironment(SDK_ENVIRONMENTS[environment]);
      } else {
        throw new Error('Failed to generate session key');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err
          : new Error('Failed to generate session key'),
      );
      setSessionKey(undefined);
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, environment]);

  useEffect(() => {
    if (apiKey) {
      refreshSessionKey();
    }
  }, [apiKey, refreshSessionKey]);

  return {
    sessionKey,
    sdkEnvironment,
    isLoading,
    error,
    refreshSessionKey,
  };
};
