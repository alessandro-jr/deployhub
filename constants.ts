
import { Repository, Branch, OperationType } from './types';

export const BRANCHES: Branch[] = ['develop', 'homolog', 'master'];

export const OPERATION_TYPES: { value: OperationType; label: string }[] = [
  { value: 'ENV_UPDATE', label: 'Atualizar ambientes' },
  { value: 'VERSION_RELEASE', label: 'Subir versão' },
];

export const REPOSITORIES: Repository[] = [
  { id: 'api-core', name: 'api-core', category: 'Backend' },
  { id: 'api-auth', name: 'api-auth', category: 'Backend' },
  { id: 'api-payments', name: 'api-payments', category: 'Backend' },
  { id: 'web-dashboard', name: 'web-dashboard', category: 'Frontend' },
  { id: 'web-marketing', name: 'web-marketing', category: 'Frontend' },
  { id: 'app-ios', name: 'app-ios', category: 'Mobile' },
  { id: 'app-android', name: 'app-android', category: 'Mobile' },
  { id: 'infra-terraform', name: 'infra-terraform', category: 'Other' },
];

export const MOCK_HISTORY = [
  {
    jobId: 'dep-7821',
    operationType: 'ENV_UPDATE' as OperationType,
    fromBranch: 'develop' as Branch,
    toBranch: 'homolog' as Branch,
    repositories: ['api-core', 'web-dashboard'],
    status: 'FINISHED' as const,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    logs: [],
  },
  {
    jobId: 'dep-7820',
    operationType: 'VERSION_RELEASE' as OperationType,
    fromBranch: 'homolog' as Branch,
    toBranch: 'master' as Branch,
    repositories: ['api-auth'],
    status: 'ERROR' as const,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    logs: [],
  },
  {
    jobId: 'dep-7819',
    operationType: 'ENV_UPDATE' as OperationType,
    fromBranch: 'develop' as Branch,
    toBranch: 'homolog' as Branch,
    repositories: ['api-payments', 'app-ios'],
    status: 'FINISHED' as const,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    logs: [],
  }
];
