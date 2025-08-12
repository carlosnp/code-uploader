import { IsArray, IsNotEmpty, IsObject } from 'class-validator';
import type { ManifestData, RepoInfo } from '../models';
import { ManifestModel } from '../models/manifest.model';

export class SaveManifestsDto implements ManifestModel {
  @IsNotEmpty()
  @IsArray()
  manifests: ManifestData[];

  @IsNotEmpty()
  @IsObject()
  repoInfo: RepoInfo;
}
