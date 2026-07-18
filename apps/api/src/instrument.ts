import * as Sentry from '@sentry/node';

/**
 * Must be imported before any other module (including reflect-metadata) so
 * Sentry's auto-instrumentation can hook Node's module loader in time - see
 * https://docs.sentry.io/platforms/javascript/guides/node/. A no-op when
 * SENTRY_DSN isn't set, consistent with how the rest of this app degrades
 * gracefully when optional infrastructure isn't configured.
 */
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? 'development',
    release: process.env.SENTRY_RELEASE,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
  });
}
