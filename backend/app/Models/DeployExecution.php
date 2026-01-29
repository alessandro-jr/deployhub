<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DeployExecution extends Model
{
    use HasFactory;

    protected $fillable = [
        'job_id',
        'owner',
        'operation_type',
        'from_branch',
        'to_branch',
        'status',
        'repositories',
        'logs'
    ];

    protected $casts = [
        'repositories' => 'array',
        'logs' => 'array',
    ];

    public function results(): HasMany
    {
        return $this->hasMany(DeployExecutionResult::class);
    }
}
