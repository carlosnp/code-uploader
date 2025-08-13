export interface GitlabFileContent {
  file_name: string;
  file_path: string;
  size: number;
  encoding: 'base64' | 'text';
  content: string;
  ref: string;
  blob_id: string;
  commit_id: string;
  last_commit_id: string;
  content_sha256?: string;
  execute_filemode?: boolean;
}
