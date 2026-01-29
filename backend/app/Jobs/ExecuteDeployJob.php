<?php

namespace App\Jobs;

use App\Models\DeployExecution;
use App\Models\DeployExecutionResult;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Exception;

class ExecuteDeployJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(protected DeployExecution $execution)
    {}

    private function addLog(string $message, string $level = 'info')
    {
        $logs = $this->execution->logs;
        $logs[] = $message;
        $this->execution->update(['logs' => $logs]);
    }

    public function handle(): void
    {
        $githubToken = config('services.github.token');
        $baseUrl = config('services.github.api_url');
        $owner = $this->execution->owner; // Usa o owner salvo na execução

        $this->execution->update(['status' => 'IN_PROGRESS']);
        
        $from = $this->execution->from_branch;
        $to = $this->execution->to_branch;

        try {
            foreach ($this->execution->repositories as $repo) {
                $this->addLog("Analisando repositório: {$repo} (Proprietário: {$owner})...");
                
                // 1. Verificar se há diferenças entre as branches
                $comparison = Http::withOptions(['verify' => false])->withToken($githubToken)
                    ->get("{$baseUrl}/repos/{$owner}/{$repo}/compare/{$to}...{$from}");

                if ($comparison->failed()) {
                    $this->addLog("Erro ao comparar branches em {$repo}: " . $comparison->body(), 'error');
                    DeployExecutionResult::create([
                        'deploy_execution_id' => $this->execution->id,
                        'repository' => $repo,
                        'status' => 'ERROR'
                    ]);
                    continue;
                }

                $diff = $comparison->json();
                if ($diff['status'] === 'identical' || empty($diff['commits'])) {
                    $this->addLog("Sem alterações pendentes em {$repo}. Pulando.", 'info');
                    DeployExecutionResult::create([
                        'deploy_execution_id' => $this->execution->id,
                        'repository' => $repo,
                        'status' => 'NO_CHANGES'
                    ]);
                    continue;
                }

                $this->addLog("Alterações detectadas em {$repo}. Criando Pull Request...");

                // 2. Criar Pull Request
                $prResponse = Http::withOptions(['verify' => false])->withToken($githubToken)
                    ->post("{$baseUrl}/repos/{$owner}/{$repo}/pulls", [
                        'title' => "[DeployHub] " . ($this->execution->operation_type === 'VERSION_RELEASE' ? 'Release' : 'Sync') . " {$from} -> {$to}",
                        'head' => $from,
                        'base' => $to,
                        'body' => "Deploy automático gerado via DeployHub.\nJob ID: {$this->execution->job_id}",
                    ]);

                if ($prResponse->successful()) {
                    $prData = $prResponse->json();
                    $this->addLog("PR criado com sucesso em {$repo}: #{$prData['number']}", 'success');
                    
                    DeployExecutionResult::create([
                        'deploy_execution_id' => $this->execution->id,
                        'repository' => $repo,
                        'status' => 'DEPLOYED',
                        'pr_url' => $prData['html_url']
                    ]);
                } else {
                    $error = $prResponse->json();
                    $msg = $error['message'] ?? 'Erro desconhecido';
                    
                    if (str_contains($msg, 'A pull request already exists')) {
                        $this->addLog("Já existe um PR aberto para {$repo}. Verifique no GitHub.", 'warn');
                        DeployExecutionResult::create([
                            'deploy_execution_id' => $this->execution->id,
                            'repository' => $repo,
                            'status' => 'ALREADY_EXISTS'
                        ]);
                    } else {
                        $this->addLog("Falha ao criar PR em {$repo}: {$msg}", 'error');
                        DeployExecutionResult::create([
                            'deploy_execution_id' => $this->execution->id,
                            'repository' => $repo,
                            'status' => 'ERROR'
                        ]);
                    }
                }
            }

            $this->execution->update(['status' => 'FINISHED']);
            $this->addLog("Pipeline finalizado com sucesso.", 'success');

        } catch (Exception $e) {
            $this->addLog("Erro crítico no Job: " . $e->getMessage(), 'error');
            $this->execution->update(['status' => 'ERROR']);
        }
    }
}
