import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  ChevronRight, 
  ExternalLink, 
  Play, 
  RefreshCw,
  GitBranch,
  Layers,
  CheckSquare,
  Square,
  AlertTriangle,
  Loader2
} from 'lucide-react';

import { deployService } from '../services/deployService.ts';
import { DeployFormData, LogEntry, DeployJob } from '../types.ts';
import Terminal from '../components/Terminal.tsx';

const deploySchema = z.object({
  operationType: z.enum(['ENV_UPDATE', 'VERSION_RELEASE']),
  fromBranch: z.string().min(1, 'Selecione a branch de origem'),
  toBranch: z.string().min(1, 'Selecione a branch de destino'),
  repositories: z.array(z.string()).min(1, 'Selecione pelo menos um repositório'),
}).refine((data) => data.fromBranch !== data.toBranch, {
  message: 'Origem e destino devem ser diferentes',
  path: ['toBranch'],
});

const DeployPage: React.FC = () => {
  const [currentJob, setCurrentJob] = useState<DeployJob | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isPolling, setIsPolling] = useState(false);
  const pollingInterval = useRef<number | null>(null);
  const queryClient = useQueryClient();

  // Busca Repositórios Reais
  const { data: rawRepos, isLoading: isLoadingRepos, isError: isErrorRepos } = useQuery({
    queryKey: ['githubRepositories'],
    queryFn: () => deployService.getRepositories(),
  });

  // Categorização Dinâmica baseada em nomes
  const categorizedRepos = useMemo(() => {
    const categories: Record<string, any[]> = {
      'Backend': [],
      'Frontend': [],
      'Mobile': [],
      'Outros': []
    };

    if (!rawRepos || !Array.isArray(rawRepos)) return categories;

    rawRepos.forEach(repo => {
      const name = repo.name?.toLowerCase() || '';
      if (name.includes('api') || name.includes('backend') || name.includes('server')) categories['Backend'].push(repo);
      else if (name.includes('web') || name.includes('dashboard') || name.includes('frontend')) categories['Frontend'].push(repo);
      else if (name.includes('app') || name.includes('mobile') || name.includes('android') || name.includes('ios')) categories['Mobile'].push(repo);
      else categories['Outros'].push(repo);
    });

    return categories;
  }, [rawRepos]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<DeployFormData>({
    resolver: zodResolver(deploySchema),
    defaultValues: {
      operationType: 'ENV_UPDATE',
      fromBranch: '',
      toBranch: '',
      repositories: [],
    }
  });

  const selectedRepositories = watch('repositories') || [];
  const firstSelectedRepo = selectedRepositories.length > 0 ? selectedRepositories[0] : null;

  // Busca Branches do primeiro repositório selecionado
  const { data: branches, isLoading: isLoadingBranches } = useQuery({
    queryKey: ['repoBranches', firstSelectedRepo],
    queryFn: () => deployService.getBranches(firstSelectedRepo!),
    enabled: !!firstSelectedRepo,
  });

  const availableBranches = useMemo(() => {
    const defaultBranches = ['develop', 'homolog', 'master'];
    const repoBranches = Array.isArray(branches) ? branches.map((b: any) => b.name) : [];
    // Combina e remove duplicatas
    return Array.from(new Set([...defaultBranches, ...repoBranches]));
  }, [branches]);

  const handleSelectAllCategory = (catRepos: any[]) => {
    const ids = catRepos.map(r => r.name);
    const allSelected = ids.every(id => selectedRepositories.includes(id));
    
    let newSelection: string[];
    if (allSelected) {
      newSelection = selectedRepositories.filter(id => !ids.includes(id));
    } else {
      newSelection = Array.from(new Set([...selectedRepositories, ...ids]));
    }
    setValue('repositories', newSelection, { shouldValidate: true });
  };

  const deployMutation = useMutation({
    mutationFn: (data: DeployFormData) => deployService.triggerDeploy(data),
    onSuccess: (data) => {
      startPolling(data.jobId);
    }
  });

  const startPolling = (jobId: string) => {
    setIsPolling(true);
    pollingInterval.current = window.setInterval(async () => {
      try {
        const job = await deployService.getJobById(jobId);
        setCurrentJob(job);
        setLogs(deployService.formatLogs(job.logs));
        if (job.status === 'FINISHED' || job.status === 'ERROR') {
          stopPolling();
          queryClient.invalidateQueries({ queryKey: ['deployHistory'] });
        }
      } catch (error) {
        stopPolling();
      }
    }, 2500);
  };

  const stopPolling = () => {
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current);
      pollingInterval.current = null;
    }
    setIsPolling(false);
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  const onSubmit = (data: DeployFormData) => {
    setLogs([]);
    setCurrentJob(null);
    deployMutation.mutate(data);
  };

  const isExecuting = deployMutation.isPending || isPolling;

  if (isLoadingRepos) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
        <p className="text-slate-400 animate-pulse font-medium">Sincronizando com GitHub...</p>
      </div>
    );
  }

  if (isErrorRepos) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center px-4">
        <AlertTriangle className="h-12 w-12 text-rose-500" />
        <h2 className="text-xl font-bold text-white">Falha na conexão</h2>
        <p className="max-w-md text-slate-400">Não foi possível conectar ao backend ou autenticar com o GitHub. Verifique suas configurações no arquivo .env.</p>
        <button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ['githubRepositories'] })}
          className="mt-4 rounded-xl bg-indigo-600 px-6 py-2 font-bold text-white hover:bg-indigo-500 transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-2 text-center items-center">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Deploy Automático</h1>
        <p className="text-slate-400 max-w-2xl">Integração real com GitHub para sincronização de branches e releases.</p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 shadow-xl">
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">Tipo de Operação</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'ENV_UPDATE', label: 'Atualizar ambientes' },
                    { value: 'VERSION_RELEASE', label: 'Subir versão' }
                  ].map((type) => (
                    <label key={type.value} className={`relative flex cursor-pointer flex-col rounded-xl border p-4 transition-all ${watch('operationType') === type.value ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500' : 'border-slate-800 bg-slate-950 hover:bg-slate-900'}`}>
                      <input type="radio" value={type.value} className="sr-only" {...register('operationType')} />
                      <span className="text-sm font-medium text-slate-200">{type.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                    <GitBranch className="h-4 w-4 text-indigo-400" /> Origem
                  </label>
                  <select {...register('fromBranch')} disabled={isExecuting} className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500 disabled:opacity-50">
                    <option value="">Selecione</option>
                    {availableBranches.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
                    <ChevronRight className="h-4 w-4 text-indigo-400" /> Destino
                  </label>
                  <select {...register('toBranch')} disabled={isExecuting} className={`w-full rounded-xl border bg-slate-950 px-4 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500 disabled:opacity-50 ${errors.toBranch ? 'border-rose-500' : 'border-slate-800'}`}>
                    <option value="">Selecione</option>
                    {availableBranches.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-300">
                  <Layers className="h-4 w-4 text-indigo-400" /> Repositórios Detectados
                </label>
                <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-4 max-h-80 overflow-y-auto custom-scrollbar">
                  {Object.entries(categorizedRepos).map(([cat, repoList]) => (
                    repoList.length > 0 && (
                      <div key={cat} className="space-y-2 mb-4">
                        <div className="flex items-center justify-between border-b border-slate-800/50 pb-1">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{cat}</h4>
                          <button type="button" disabled={isExecuting} onClick={() => handleSelectAllCategory(repoList)} className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                            {repoList.every(r => selectedRepositories.includes(r.name)) ? <CheckSquare className="h-3 w-3" /> : <Square className="h-3 w-3" />} Todos
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-1">
                          {repoList.map((repo) => (
                            <label key={repo.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-900 transition-colors">
                              <input type="checkbox" value={repo.name} disabled={isExecuting} {...register('repositories')} className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500" />
                              <span className="text-xs text-slate-300 truncate" title={repo.name}>{repo.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  ))}
                </div>
                {errors.repositories && <p className="mt-2 text-xs text-rose-500">{errors.repositories.message}</p>}
                {!firstSelectedRepo && <div className="mt-2 flex items-center gap-1.5 text-[10px] text-amber-400/80 bg-amber-400/5 p-2 rounded-lg border border-amber-400/10"><AlertTriangle className="h-3 w-3" /> Selecione um repositório para listar as branches.</div>}
              </div>
            </div>

            <button type="submit" disabled={isExecuting || !isValid} className={`group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl px-4 py-4 font-bold text-white transition-all ${isExecuting || !isValid ? 'cursor-not-allowed bg-slate-800 text-slate-500' : 'bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30'}`}>
              {isExecuting ? <><RefreshCw className="h-5 w-5 animate-spin" /><span>Comunicando com GitHub...</span></> : <><Play className="h-5 w-5" /><span>Disparar Deploy Real</span></>}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7">
          <div className="space-y-6">
            <Terminal logs={logs} isLoading={isExecuting} />
            <AnimatePresence>
              {currentJob && currentJob.status === 'FINISHED' && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 shadow-xl">
                  <div className="mb-6 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">Resultados da API</h3>
                    <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Pipeline Finalizado
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-800 bg-slate-900/50 text-xs font-bold uppercase text-slate-500">
                        <tr><th className="px-4 py-3">Repositório</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Link PR</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 text-slate-300">
                        {currentJob.results?.map((res, i) => (
                          <tr key={i} className="hover:bg-slate-900/50">
                            <td className="px-4 py-3 font-medium text-xs">{res.repository}</td>
                            <td className="px-4 py-3">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${res.status === 'DEPLOYED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/10 text-slate-400'}`}>
                                    {res.status}
                                </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {res.prUrl ? <a href={res.prUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 text-xs">Acessar GitHub <ExternalLink className="h-3 w-3" /></a> : <span className="text-slate-600">-</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeployPage;