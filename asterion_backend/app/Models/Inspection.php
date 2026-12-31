<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Inspection extends Model
{
    protected $fillable = [
        'client_uuid',
        'project_id',
        'created_by',
        'title',
        'inspection_date',
        'site_location',
        'notes',
        'findings',
        'status',
        'revision',
        'client_name',
        'client_organisation',
        'signature_path',
        'signature_sha256',
        'signed_by',
        'signed_at',
        'signed_record_hash',
    ];

    protected $hidden = ['signature_path'];

    protected function casts(): array
    {
        return [
            'inspection_date' => 'date:Y-m-d',
            'findings' => 'array',
            'revision' => 'integer',
            'signed_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function signer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'signed_by');
    }

    public function evidence(): HasMany
    {
        return $this->hasMany(InspectionEvidence::class)->orderBy('id');
    }

    public function conflicts(): HasMany
    {
        return $this->hasMany(InspectionSyncConflict::class)->orderByDesc('id');
    }

    public function corrections(): HasMany
    {
        return $this->hasMany(InspectionCorrection::class)->orderBy('id');
    }
}
