import { HandlerErrorResult } from '../handler-error-result.model';

/**
 * Data de la verificacion de un proyecto en gitlab
 */
export interface CreateCommitData {
  commitId: string | number;
  commitMessage: string;
  project: string;
  branch: string;
  action: string;
  filePath: string;
}

export interface CreateCommitPayload {
  data?: CreateCommitData;
  error?: HandlerErrorResult;
}
