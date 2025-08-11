export interface CommitAction {
  action: 'create' | 'update' | 'delete';
  file_path: string;
  content: string;
  encoding?: 'base64';
}
