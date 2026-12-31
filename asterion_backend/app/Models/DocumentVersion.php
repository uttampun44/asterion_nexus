<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DocumentVersion extends Model
{
    protected $fillable = [
        'resource_id',
        'version_number',
        'variant_region',
        'variant_of_version_id',
        'original_file_name',
        'storage_path',
        'mime_type',
        'file_size',
        'summary',
        'submitted_by',
        'status',
        'resolved_by',
        'resolution_rationale',
    ];

    protected $hidden = ['storage_path'];

    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'version_number' => 'integer',
        ];
    }

    public function resource(): BelongsTo
    {
        return $this->belongsTo(KnowledgeResource::class, 'resource_id');
    }

    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function sourceVersion(): BelongsTo
    {
        return $this->belongsTo(self::class, 'variant_of_version_id');
    }

    public function contribution(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Contribution::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(ReviewDecision::class, 'document_version_id');
    }
}
