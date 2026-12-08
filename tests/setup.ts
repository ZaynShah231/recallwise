// Tests always use the separate test database, never the dev or production one.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgresql://postgres@localhost:5432/recallwise_test";
process.env.SESSION_SECRET = "test-secret-0123456789abcdef";
process.env.APP_URL = "http://localhost:3000";
delete process.env.RESEND_API_KEY;
process.env.RECALL_RETRY_DELAY_MS = "0"; // no waiting between retries in tests
