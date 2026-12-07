import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  pg: {
    host: process.env.PGHOST || '',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'webaccess',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
  },
  llm: {
    provider: process.env.LLM_PROVIDER || 'gemini',
    model: process.env.LLM_MODEL || 'gemini-4-hydrogen',
    apiKey: process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || '',
  },
};
