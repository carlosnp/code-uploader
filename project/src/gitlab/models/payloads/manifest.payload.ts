import { HandlerErrorResult } from '../handler-error-result.model';
import { CreateCommitData } from './create-commit.payload';

export type ManifestType = CreateCommitData;

export interface ManifestPayload {
  data?: ManifestType;
  error?: HandlerErrorResult;
}
