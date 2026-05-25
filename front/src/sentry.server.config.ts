import * as Sentry from "@sentry/nextjs";
import { serverSentryOptions } from "@/instrumentation/sentryOptions";

Sentry.init(serverSentryOptions);
