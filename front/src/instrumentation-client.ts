import * as Sentry from "@sentry/nextjs";
import { getBaseSentryOptions } from "@/instrumentation/sentryOptions";

Sentry.init(getBaseSentryOptions());

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
