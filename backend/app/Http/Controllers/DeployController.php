<?php

namespace App\Http\Controllers;

use App\Models\DeployExecution;
use App\Jobs\ExecuteDeployJob;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

class DeployController extends Controller
{
    private function getGithubConfig()
    {
        return [
            'token' => config('services.github.token'),
            'org' => config('services.github.org'),
            'base_url' => config('services.github.api_url'),
        ];
    }

    /**
     * Resolve o proprietário (Owner) dos repositórios.
     * Se a organização estiver configurada, usa ela. 
     * Caso contrário, busca o login do usuário dono do token.
     */
    private function resolveOwner()
    {
        $config = $this->getGithubConfig();
        
        if (!empty($config['org'])) {
            return $config['org'];
        }

        try {
            // Cache para evitar chamadas repetitivas ao /user
            return Cache::remember('github_user_owner', 3600, function () use ($config) {
                $response = Http::withOptions(['verify' => false])->withToken($config['token'])
                    ->get("{$config['base_url']}/user");
                
                \Illuminate\Support\Facades\Log::info('GitHub User Response', ['status' => $response->status(), 'body' => $response->body()]);

                return $response->json()['login'] ?? null;
            });
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('GitHub User Owner Error: ' . $e->getMessage());
            return null;
        }
    }

    public function getRepositories()
    {
        $config = $this->getGithubConfig();
        $owner = $this->resolveOwner();
        
        if (!$owner) {
            return response()->json(['error' => 'Não foi possível determinar o proprietário do GitHub.'], 400);
        }

        // Tenta buscar da organização primeiro se configurada
        if (!empty($config['org'])) {
            $response = Http::withToken($config['token'])
                ->withoutVerifying()
                ->get("{$config['base_url']}/orgs/{$owner}/repos", [
                    'per_page' => 100,
                    'sort' => 'updated'
                ]);
            
            if ($response->successful()) {
                return $response->json();
            }
        }

        // Busca repositórios do usuário (pessoais)
        $response = Http::withToken($config['token'])
            ->withoutVerifying()
            ->get("{$config['base_url']}/user/repos", [
                'per_page' => 100,
                'affiliation' => 'owner',
                'sort' => 'updated'
            ]);

        return $response->json();
    }

    public function getBranches($repo)
    {
        $config = $this->getGithubConfig();
        $owner = $this->resolveOwner();

        $response = Http::withToken($config['token'])
            ->withoutVerifying()
            ->get("{$config['base_url']}/repos/{$owner}/{$repo}/branches");

        return $response->json();
    }

    public function execute(Request $request)
    {
        $validated = $request->validate([
            'operationType' => 'required|in:ENV_UPDATE,VERSION_RELEASE',
            'fromBranch' => 'required|string',
            'toBranch' => 'required|string',
            'repositories' => 'required|array',
        ]);

        $owner = $this->resolveOwner();
        $jobId = (string) Str::uuid();

        $execution = DeployExecution::create([
            'job_id' => $jobId,
            'owner' => $owner,
            'operation_type' => $validated['operationType'],
            'from_branch' => $validated['fromBranch'],
            'to_branch' => $validated['toBranch'],
            'repositories' => $validated['repositories'],
            'status' => 'PENDING',
            'logs' => ['Processo iniciado. Validando ambiente no GitHub...'],
        ]);

        ExecuteDeployJob::dispatch($execution);

        return response()->json(['jobId' => $jobId]);
    }

    public function history()
    {
        $history = DeployExecution::with('results')->orderBy('created_at', 'desc')->get();
        
        return response()->json($history->map(function($h) {
            return [
                'jobId' => $h->job_id,
                'owner' => $h->owner,
                'operationType' => $h->operation_type,
                'fromBranch' => $h->from_branch,
                'toBranch' => $h->to_branch,
                'status' => $h->status,
                'repositories' => $h->repositories,
                'createdAt' => $h->created_at->toISOString(),
            ];
        }));
    }

    public function show($jobId)
    {
        $execution = DeployExecution::with('results')->where('job_id', $jobId)->firstOrFail();

        return response()->json([
            'jobId' => $execution->job_id,
            'owner' => $execution->owner,
            'status' => $execution->status,
            'operationType' => $execution->operation_type,
            'fromBranch' => $execution->from_branch,
            'toBranch' => $execution->to_branch,
            'repositories' => $execution->repositories,
            'logs' => $execution->logs,
            'createdAt' => $execution->created_at->toISOString(),
            'results' => $execution->results->map(function($r) {
                return [
                    'repository' => $r->repository,
                    'status' => $r->status,
                    'prUrl' => $r->pr_url
                ];
            })
        ]);
    }
}
