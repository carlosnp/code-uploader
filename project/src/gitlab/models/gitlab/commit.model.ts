export interface GitlabCommit {
  id: string;
  short_id: string;
  title: string;
  message: string;
  author_name: string;
  author_email: string;
  authored_date: string;
  committer_name: string;
  committer_email: string;
  committed_date: string;
  created_at: string;
  parent_ids: string[];
  web_url: string;
  status?: string;
  last_pipeline?: CommitLastPipeline;
  stats?: CommitStats;
}

export interface CommitLastPipeline {
  id: number;
  sha: string;
  ref: string;
  status: string;
  web_url: string;
}

export interface CommitStats {
  additions: number;
  deletions: number;
  total: number;
}