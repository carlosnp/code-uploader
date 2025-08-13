export interface GitlabProject {
  id: number;
  description: string | null;
  name: string;
  name_with_namespace: string;
  path: string;
  path_with_namespace: string;
  created_at: string;
  default_branch: string;
  tag_list: string[];
  topics: string[];
  ssh_url_to_repo: string;
  http_url_to_repo: string;
  web_url: string;
  readme_url: string | null;
  forks_count: number;
  avatar_url: string | null;
  star_count: number;
  last_activity_at: string;
  visibility: 'private' | 'internal' | 'public';
  namespace: Namespace;
  container_registry_image_prefix?: string;
  _links: Links;
  marked_for_deletion_at: string | null;
  marked_for_deletion_on: string | null;
  packages_enabled: boolean;
  empty_repo: boolean;
  archived: boolean;
  resolve_outdated_diff_discussions: boolean;
  container_expiration_policy: ContainerExpirationPolicy;
  repository_object_format: 'sha1' | 'sha256';
  issues_enabled: boolean;
  merge_requests_enabled: boolean;
  wiki_enabled: boolean;
  jobs_enabled: boolean;
  snippets_enabled: boolean;
  container_registry_enabled: boolean;
  service_desk_enabled: boolean;
  service_desk_address: string;
  can_create_merge_request_in: boolean;
  issues_access_level: 'disabled' | 'private' | 'enabled';
  repository_access_level: 'disabled' | 'private' | 'enabled';
  merge_requests_access_level: 'disabled' | 'private' | 'enabled';
  forking_access_level: 'disabled' | 'private' | 'enabled';
  wiki_access_level: 'disabled' | 'private' | 'enabled';
  builds_access_level: 'disabled' | 'private' | 'enabled';
  snippets_access_level: 'disabled' | 'private' | 'enabled';
  pages_access_level: 'disabled' | 'private' | 'enabled';
  analytics_access_level: 'disabled' | 'private' | 'enabled';
  container_registry_access_level: 'disabled' | 'private' | 'enabled';
  security_and_compliance_access_level: 'disabled' | 'private' | 'enabled';
  releases_access_level: 'disabled' | 'private' | 'enabled';
  environments_access_level: 'disabled' | 'private' | 'enabled';
  feature_flags_access_level: 'disabled' | 'private' | 'enabled';
  infrastructure_access_level: 'disabled' | 'private' | 'enabled';
  monitor_access_level: 'disabled' | 'private' | 'enabled';
  model_experiments_access_level: 'disabled' | 'private' | 'enabled';
  model_registry_access_level: 'disabled' | 'private' | 'enabled';
  emails_disabled: boolean;
  emails_enabled: boolean;
  shared_runners_enabled: boolean;
  lfs_enabled: boolean;
  creator_id: number;
  import_url: string | null;
  import_type: string | null;
  import_status: string;
  import_error: string | null;
  open_issues_count: number;
  description_html: string;
  updated_at: string;
  ci_default_git_depth: number;
  ci_delete_pipelines_in_seconds: number | null;
  ci_forward_deployment_enabled: boolean;
  ci_forward_deployment_rollback_allowed: boolean;
  ci_job_token_scope_enabled: boolean;
  ci_separated_caches: boolean;
  ci_allow_fork_pipelines_to_run_in_parent_project: boolean;
  ci_id_token_sub_claim_components: string[];
  build_git_strategy: 'fetch' | 'clone';
  keep_latest_artifact: boolean;
  restrict_user_defined_variables: boolean;
  ci_pipeline_variables_minimum_override_role: 'developer' | 'maintainer';
  runner_token_expiration_interval: number | null;
  group_runners_enabled: boolean;
  auto_cancel_pending_pipelines: 'enabled' | 'disabled' | 'never';
  build_timeout: number;
  auto_devops_enabled: boolean;
  auto_devops_deploy_strategy: 'continuous' | 'manual' | 'timed_incremental';
  ci_push_repository_for_job_token_allowed: boolean;
  runners_token: string;
  ci_config_path: string;
  public_jobs: boolean;
  shared_with_groups: any[];
  only_allow_merge_if_pipeline_succeeds: boolean;
  allow_merge_on_skipped_pipeline: boolean;
  request_access_enabled: boolean;
  only_allow_merge_if_all_discussions_are_resolved: boolean;
  remove_source_branch_after_merge: boolean;
  printing_merge_request_link_enabled: boolean;
  merge_method: 'merge' | 'rebase' | 'fast_forward';
  merge_request_title_regex: string | null;
  merge_request_title_regex_description: string | null;
  squash_option: 'default_off' | 'default_on' | 'always' | 'never';
  enforce_auth_checks_on_uploads: boolean;
  suggestion_commit_message: string | null;
  merge_commit_template: string | null;
  squash_commit_template: string | null;
  issue_branch_template: string | null;
  warn_about_potentially_unwanted_characters: boolean;
  autoclose_referenced_issues: boolean;
  max_artifacts_size: number | null;
  external_authorization_classification_label: string;
  requirements_enabled: boolean;
  requirements_access_level: string;
  security_and_compliance_enabled: boolean;
  compliance_frameworks: any[];
  web_based_commit_signing_enabled: boolean;
  permissions: Permissions;
  // Estos campos pueden variar dependiendo de la versión de GitLab,
  // pero son comunes en la respuesta.
  owner?: Owner;
  approvals_before_merge?: number;
  mirror?: boolean;
  mirror_user_id?: number | null;
  mirror_last_successful_update_at?: string | null;
  mirror_last_update_at?: string | null;
}

export interface Namespace {
  id: number;
  name: string;
  path: string;
  kind: 'group' | 'user';
  full_path: string;
  parent_id: number | null;
  avatar_url: string | null;
  web_url: string;
}

export interface Links {
  self: string;
  issues: string;
  merge_requests: string;
  repo_branches: string;
  labels: string;
  events: string;
  members: string;
  cluster_agents: string;
}

export interface ContainerExpirationPolicy {
  cadence: string;
  enabled: boolean;
  keep_n: number;
  older_than: string;
  name_regex: string;
  name_regex_keep: string | null;
  next_run_at: string;
}

export interface Permissions {
  project_access: { access_level: number; notification_level: number } | null;
  group_access: { access_level: number; notification_level: number } | null;
}

export interface Owner {
  id: number;
  name: string;
  username: string;
  state: 'active' | 'blocked';
  avatar_url: string;
  web_url: string;
}