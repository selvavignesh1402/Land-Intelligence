import { config as dotenvConfig } from 'dotenv';
dotenvConfig({ override: true });

function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}. Check your .env file.`);
  }
  return value;
}

function optional(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  nvidiaApiKey: required('NVIDIA_API_KEY'),
  nvidiaModel: optional('NVIDIA_MODEL', 'meta/llama-3.1-8b-instruct'),
  nvidiaBaseUrl: optional('NVIDIA_BASE_URL', 'https://integrate.api.nvidia.com'),
  port: parseInt(optional('PORT', '3001'), 10),
  logLevel: optional('LOG_LEVEL', 'info'),
};
