
<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DeployController;

Route::prefix('deploy')->group(function () {
    Route::get('/repositories', [DeployController::class, 'getRepositories']);
    Route::get('/branches/{repo}', [DeployController::class, 'getBranches']);
    Route::post('/execute', [DeployController::class, 'execute']);
    Route::get('/history', [DeployController::class, 'history']);
    Route::get('/history/{jobId}', [DeployController::class, 'show']);
});
