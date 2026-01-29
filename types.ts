
// Types for deployment operations and entities

export type OperationType = 'ENV_UPDATE' | 'VERSION_RELEASE';

export type Branch = 'develop' | 'homolog' | 'master';

export type RepoCategory = 'Backend' | 'Frontend' | 'Mobile' | 'Other';

export interface Repository {
  id: string;
  name: string;
  category: RepoCategory;
}

export type DeployStatus = 'PENDING' | 'IN_PROGRESS' | 'FINISHED' | 'ERROR';

export interface LogEntry {
  timestamp: string;
  message: string;
  level: 'info' | 'warn' | 'error' | 'success';
}

export interface DeployJob {
  jobId: string;
  operationType: OperationType;
  fromBranch: Branch;
  toBranch: Branch;
  repositories: string[];
  status: DeployStatus;
  createdAt: string;
  logs: string[]; // In Laravel context, logs are often simple strings or JSON
  results?: Array<{
    repository: string;
    status: string;
    prUrl?: string;
  }>;
}

/**
 * Updated fromBranch and toBranch to string to accommodate the initial empty 
 * state in the UI forms and to match Zod's inferred types for form validation.
 */
export interface DeployFormData {
  operationType: OperationType;
  fromBranch: string;
  toBranch: string;
  repositories: string[];
}
