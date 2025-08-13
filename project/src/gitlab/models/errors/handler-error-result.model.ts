export interface HandlerErrorResult {
  code?: string;
  message: string;
  status?: number;
  data: Record<string, any>;
}
