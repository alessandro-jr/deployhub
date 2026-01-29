<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DeployExecutionResult extends Model
{
    use HasFactory;

    protected $fillable = [
        'deploy_execution_id',
        'repository',
        'status',
        'pr_url'
    ];
}
