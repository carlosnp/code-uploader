export interface CommitAction {
  action: 'create' | 'update';
  file_path: string;
  content: string;
}
