import { ManifestData } from './manifest-data.model';
import { RepoInfo } from './repo-Info.model';

export interface ManifestModel {
  manifests: ManifestData[];
  repoInfo: RepoInfo;
}
