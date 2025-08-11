import { HandlerErrorResult } from '../handler-error-result.model';

/**
 * Data de la verificacion de un proyecto en gitlab
 */
export interface VerifyGitlabData {
  id: string | number;
  name: string;
  project: string;
}

export interface VerifyGitlabPayload {
  data?: VerifyGitlabData;
  error?: HandlerErrorResult;
  exist: boolean;
}
