
import { DeployFormData, DeployJob, LogEntry, Repository } from '../types';

const API_BASE_URL = '/api/deploy';

export const deployService = {
  async getRepositories(): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/repositories`);
    if (!response.ok) throw new Error('Erro ao buscar repositórios do GitHub');
    return response.json();
  },

  async getBranches(repo: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/branches/${repo}`);
    if (!response.ok) throw new Error('Erro ao buscar branches');
    return response.json();
  },

  async triggerDeploy(data: DeployFormData): Promise<{ jobId: string }> {
    const response = await fetch(`${API_BASE_URL}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Erro ao disparar deploy');
    return response.json();
  },

  async getDeployHistory(): Promise<DeployJob[]> {
    const response = await fetch(`${API_BASE_URL}/history`);
    if (!response.ok) throw new Error('Erro ao buscar histórico');
    return response.json();
  },

  async getJobById(jobId: string): Promise<DeployJob> {
    const response = await fetch(`${API_BASE_URL}/history/${jobId}`);
    if (!response.ok) throw new Error('Erro ao buscar detalhes do deploy');
    return response.json();
  },

  formatLogs(logs: string[] | undefined): LogEntry[] {
    if (!logs) return [];
    return logs.map((msg, i) => ({
      timestamp: new Date().toISOString(),
      message: msg,
      level: msg.toLowerCase().includes('erro') || msg.toLowerCase().includes('falha') ? 'error' : 
             msg.toLowerCase().includes('sucesso') || msg.toLowerCase().includes('detectadas') ? 'success' : 
             msg.toLowerCase().includes('analisando') ? 'info' : 'info'
    }));
  }
};
