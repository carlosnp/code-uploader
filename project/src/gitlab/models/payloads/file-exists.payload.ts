import { HandlerErrorResult } from '../handler-error-result.model';

/**
 * Data de la verificacion de un proyecto en gitlab
 */
export interface FileExistsData {
  fileName: string;
  filePath: string;
  branch: string;
}

export interface FileExistsPayload {
  data?: FileExistsData;
  error?: HandlerErrorResult;
  exist: boolean;
}
