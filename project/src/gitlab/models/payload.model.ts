import { HandlerErrorResult } from './handler-error-result.model';

export interface Payload {
  data?: Record<string, unknown>;
  error?: HandlerErrorResult;
  message?: string;
  exist?: boolean;
}
