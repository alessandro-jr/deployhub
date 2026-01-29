
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('deploy_executions', function (Blueprint $table) {
            $table->id();
            $table->uuid('job_id')->unique();
            $table->string('owner'); // Adicionado para rastrear se é Org ou User
            $table->string('operation_type');
            $table->string('from_branch');
            $table->string('to_branch');
            $table->string('status');
            $table->json('repositories');
            $table->json('logs');
            $table->timestamps();
        });

        Schema::create('deploy_execution_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('deploy_execution_id')->constrained()->onDelete('cascade');
            $table->string('repository');
            $table->string('status');
            $table->string('pr_url')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deploy_execution_results');
        Schema::dropIfExists('deploy_executions');
    }
};
