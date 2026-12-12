import type { Instrumentation } from 'next';
import { requestErrorEvent } from './lib/operations/events';
// No outbound telemetry, request headers/body/query, error message or stack.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  console.error(JSON.stringify(await requestErrorEvent(error,request.method,context.routePath,context.routeType)));
};
