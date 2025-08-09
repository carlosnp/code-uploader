import { IsNotEmpty, IsObject } from 'class-validator';
import type { ManifestData, RepoInfo } from '../models';

export class SaveManifestDto {
  @IsNotEmpty()
  @IsObject()
  manifest: ManifestData;

  @IsNotEmpty()
  @IsObject()
  repoInfo: RepoInfo;
}
