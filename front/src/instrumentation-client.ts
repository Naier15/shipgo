import * as Sentry from "@sentry/nextjs";
import { clientSentryOptions } from "@/instrumentation/sentryOptions";

Sentry.init(clientSentryOptions);
