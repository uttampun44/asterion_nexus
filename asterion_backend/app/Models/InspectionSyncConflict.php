<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InspectionSyncConflict extends Model
{
    protected $hidden = ['signature_path'];

    protected $fillable = [
        'inspection_id',
        'client_revision_uuid',
        'base_revision',
        'submitted_payload',
        'server_snapshot',
        'signature_path',
        'signature_sha256',
        'status',
        'resolved_by',
        'resolution',
    ];

    protected function casts(): array
    {
        return [
            'submitted_payload' => 'array',
            'server_snapshot' => 'array',
            'base_revision' => 'integer',
        ];
    }

    public function inspection(): BelongsTo
    {
        return $this->belongsTo(Inspection::class);
    }
}
