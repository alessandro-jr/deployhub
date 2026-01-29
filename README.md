
# 🚀 DeployHub - Dashboard de Deploy Automático

Este projeto utiliza **Laravel 11** no backend e **React (Vite/Next)** no frontend.

## 🛠 Pré-requisitos
- PHP 8.3+
- Composer
- Node.js 18+ & NPM/Yarn
- SQLite (ou outro banco de sua preferência)

## 📦 Instalação do Backend (Laravel)
Agora o backend já está pronto para rodar dentro de `backend/`.

1. Acesse a pasta do backend:
   ```bash
   cd backend
   ```
2. Instale as dependências:
   > **Nota:** Se não tiver o Composer no PATH, use `php composer.phar install`. O arquivo `composer.phar` já está na pasta.
   ```bash
   php composer.phar install
   ```
3. Configure o arquivo `.env`:
   - `DB_CONNECTION=sqlite` (já configurado)
   - `GITHUB_TOKEN=...` (obrigatório)
   - `GITHUB_ORG=` (opcional)
   - `GITHUB_API_URL=https://api.github.com`
4. Gere a chave da aplicação (se necessário):
   ```bash
   php artisan key:generate
   ```
5. Execute as migrations:
   ```bash
   php artisan migrate
   ```
6. Inicie o servidor:
   ```bash
   php artisan serve
   ```
7. Para processar filas (deploys), use o worker:
   ```bash
   php artisan queue:work
   ```

Se você usar apenas o frontend, pode ignorar esta seção.

## 💻 Instalação do Frontend (React)
1. Na raiz do projeto:
   ```bash
   npm install
   ```
2. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## 🔑 Token do GitHub
O token deve ser inserido no arquivo `.env` sob a chave `GITHUB_TOKEN`. 
Ele é utilizado no `ExecuteDeployJob.php` para autenticar as requisições à API do GitHub (ex: criar PRs, listar branches).
