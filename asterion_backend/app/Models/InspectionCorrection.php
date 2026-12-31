<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InspectionCorrection extends Model
{
    protected $fillable = [
        'client_uuid',
        'inspection_id',
        'source_conflict_id',
        'created_by',
        'notes',
        'findings',
        'signature_path',
        'signature_sha256',
    ];

    protected $hidden = ['signature_path'];

    protected function casts(): array
    {
        return ['findings' => 'array'];
    }

    public function inspection(): BelongsTo
    {
        return $this->belongsTo(Inspection::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function conflict(): BelongsTo
    {
        return $this->belongsTo(InspectionSyncConflict::class, 'source_conflict_id');
    }
}
