<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReviewDecision extends Model
{
    protected $fillable = [
        'document_version_id',
        'reviewer_id',
        'outcome',
        'comment',
        'is_steward_resolution',
    ];

    protected function casts(): array
    {
        return ['is_steward_resolution' => 'boolean'];
    }

    public function version(): BelongsTo
    {
        return $this->belongsTo(DocumentVersion::class, 'document_version_id');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }
}
