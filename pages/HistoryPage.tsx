
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import { 
  Search, 
  Calendar, 
  Clock, 
  ArrowRight, 
  ExternalLink,
  ChevronRight,
  Info,
  X,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

import { deployService } from '../services/deployService.ts';
import { DeployJob } from '../types.ts';

const HistoryPage: React.FC = () => {
  const [selectedJob, setSelectedJob] = useState<DeployJob | null>(null);

  const { data: history, isLoading, isError } = useQuery({
    queryKey: ['deployHistory'],
    queryFn: () => deployService.getDeployHistory(),
  });

  const getStatusBadge = (status: DeployJob['status']) => {
    switch (status) {
      case 'FINISHED':
        return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-400 border border-emerald-500/20">FINISHED</span>;
      case 'ERROR':
        return <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2 py-0.5 text-xs font-bold text-rose-400 border border-rose-500/20">ERROR</span>;
      case 'PENDING':
        return <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-500/10 px-2 py-0.5 text-xs font-bold text-slate-400 border border-slate-500/20">PENDING</span>;
      case 'IN_PROGRESS':
        return <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-bold text-indigo-400 border border-indigo-500/20">IN_PROGRESS</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-bold text-indigo-400 border border-indigo-500/20">{status}</span>;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Histórico de Deploys</h1>
          <p className="mt-2 text-slate-400">Rastreabilidade completa de todas as execuções e alterações realizadas.</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input 
            type="text" 
            placeholder="Filtrar por ID ou branch..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-10 py-2.5 text-sm text-slate-200 outline-none transition-colors focus:border-indigo-500 sm:w-64"
          />
        </div>
      </header>

      {/* History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/50 shadow-xl backdrop-blur-sm">
        {isLoading ? (
          <div className="flex h-64 flex-col items-center justify-center gap-4">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
            <p className="text-sm font-medium text-slate-400">Carregando execuções...</p>
          </div>
        ) : isError ? (
          <div className="flex h-64 flex-col items-center justify-center gap-4 p-6 text-center">
            <AlertCircle className="h-10 w-10 text-rose-500" />
            <p className="text-sm font-medium text-slate-400">Erro ao carregar histórico. Verifique se o backend está ativo.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <tr>
                <th className="px-6 py-4">Job ID</th>
                <th className="px-6 py-4">Operação</th>
                <th className="px-6 py-4">Fluxo (Origem → Destino)</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Data e Hora</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-slate-300">
              {Array.isArray(history) && history?.map((job) => (
                <tr key={job.jobId} className="group hover:bg-slate-800/30">
                  <td className="px-6 py-4 font-mono font-medium text-indigo-400">{job.jobId.substring(0, 8)}...</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-200">
                        {job.operationType === 'ENV_UPDATE' ? 'Atualização' : 'Nova Versão'}
                      </span>
                      <span className="text-[10px] text-slate-500 uppercase">{job.repositories?.length || 0} repositórios</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-950 px-2 py-1 text-xs font-semibold text-slate-400 border border-slate-800">{job.fromBranch}</span>
                      <ArrowRight className="h-3 w-3 text-slate-600" />
                      <span className="rounded bg-slate-950 px-2 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/20">{job.toBranch}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">{getStatusBadge(job.status)}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col text-xs text-slate-400">
                      <div className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(job.createdAt).toLocaleDateString()}</div>
                      <div className="flex items-center gap-1 mt-0.5"><Clock className="h-3 w-3" /> {new Date(job.createdAt).toLocaleTimeString()}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Dialog.Root open={selectedJob?.jobId === job.jobId} onOpenChange={(open) => !open && setSelectedJob(null)}>
                      <Dialog.Trigger asChild>
                        <button 
                          onClick={() => setSelectedJob(job)}
                          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-indigo-400 transition-colors hover:text-indigo-300"
                        >
                          Detalhes <ChevronRight className="h-4 w-4" />
                        </button>
                      </Dialog.Trigger>
                      <Dialog.Portal>
                        <Dialog.Overlay className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-md transition-opacity" />
                        <Dialog.Content className="fixed left-[50%] top-[50%] z-[70] w-full max-w-3xl translate-x-[-50%] translate-y-[-50%] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl focus:outline-none">
                          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg bg-indigo-600/20 p-1.5">
                                <Info className="h-full w-full text-indigo-400" />
                              </div>
                              <Dialog.Title className="text-lg font-bold text-white leading-none">
                                Deploy {job.jobId.substring(0, 8)}
                              </Dialog.Title>
                            </div>
                            <Dialog.Close asChild>
                              <button className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-800 hover:text-white">
                                <X className="h-5 w-5" />
                              </button>
                            </Dialog.Close>
                          </div>

                          <div className="max-h-[70vh] overflow-y-auto p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                              <div className="space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Resumo</h3>
                                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
                                  <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Tipo:</span>
                                    <span className="text-slate-200">{job.operationType}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Status Geral:</span>
                                    {getStatusBadge(job.status)}
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Fluxo:</span>
                                    <span className="text-slate-200 font-mono text-xs">{job.fromBranch} → {job.toBranch}</span>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Infra</h3>
                                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
                                  <div className="flex flex-wrap gap-2">
                                    {job.repositories?.map(repo => (
                                      <span key={repo} className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-medium text-indigo-300 border border-slate-800">
                                        {repo}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Build Artifacts & PRs</h3>
                                <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-slate-900/50 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                                            <tr>
                                                <th className="px-4 py-2">Repo</th>
                                                <th className="px-4 py-2">Status</th>
                                                <th className="px-4 py-2 text-right">Link</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800 text-slate-300">
                                            {job.results?.map((res) => (
                                                <tr key={res.repository} className="hover:bg-slate-900/30">
                                                    <td className="px-4 py-3 font-medium text-xs">{res.repository}</td>
                                                    <td className="px-4 py-3">
                                                        <span className={`text-[10px] font-bold ${res.status === 'ERROR' ? 'text-rose-400' : 'text-emerald-400'}`}>
                                                            {res.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {res.prUrl ? (
                                                            <a href={res.prUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300">
                                                                <ExternalLink className="h-3.5 w-3.5 inline" />
                                                            </a>
                                                        ) : '-'}
                                                    </td>
                                                </tr>
                                            ))}
                                            {(!job.results || job.results.length === 0) && (
                                                <tr>
                                                    <td colSpan={3} className="px-4 py-8 text-center text-slate-600 italic text-xs">Nenhum resultado gerado para esta execução.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="mt-8 space-y-4">
                              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Logs Completos</h3>
                              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-400 max-h-48 overflow-y-auto">
                                {deployService.formatLogs(job.logs).map((log, i) => (
                                  <div key={i} className="mb-1">
                                    <span className="text-slate-600 mr-2">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                                    <span className={log.level === 'error' ? 'text-rose-400' : log.level === 'success' ? 'text-emerald-400' : 'text-slate-300'}>
                                      {log.message}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-slate-800 bg-slate-950/50 px-6 py-4 flex justify-end">
                            <Dialog.Close asChild>
                              <button className="rounded-xl bg-slate-800 px-6 py-2 text-sm font-bold text-white transition-all hover:bg-slate-700">
                                Fechar
                              </button>
                            </Dialog.Close>
                          </div>
                        </Dialog.Content>
                      </Dialog.Portal>
                    </Dialog.Root>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
