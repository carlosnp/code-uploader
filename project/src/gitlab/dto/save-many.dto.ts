import { IsArray, IsNotEmpty, IsObject } from 'class-validator';
import type { ManifestData, RepoInfo } from '../models';

export class SaveManifestsDto {
  @IsNotEmpty()
  @IsArray()
  manifests: ManifestData[];

  @IsNotEmpty()
  @IsObject()
  repoInfo: RepoInfo;
}
