<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KnowledgeResource extends Model
{
    protected $table = 'resources';

    protected $fillable = [
        'project_id',
        'created_by',
        'title',
        'description',
        'current_version_id',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function currentVersion(): BelongsTo
    {
        return $this->belongsTo(DocumentVersion::class, 'current_version_id');
    }

    public function versions(): HasMany
    {
        return $this->hasMany(DocumentVersion::class, 'resource_id')->orderByDesc('version_number');
    }

    public function contributions(): HasMany
    {
        return $this->hasMany(Contribution::class, 'resource_id');
    }
}
