import { HandlerErrorResult } from '../errors';

export interface Payload {
  data?: Record<string, unknown>;
  error?: HandlerErrorResult;
  message?: string;
  exist?: boolean;
}
