const getRequiredEnv = (key: keyof ImportMetaEnv): string => {
  const value = import.meta.env[key]

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`)
  }

  return value
}

export const env = {
  backendUrl: getRequiredEnv('VITE_BACKEND_URL'),
  sessionId: getRequiredEnv('VITE_SESSION_ID'),
} as const
