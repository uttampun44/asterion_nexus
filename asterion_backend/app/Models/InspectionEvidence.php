<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InspectionEvidence extends Model
{
    protected $fillable = [
        'client_uuid',
        'inspection_id',
        'uploaded_by',
        'original_file_name',
        'storage_path',
        'mime_type',
        'file_size',
        'sha256',
    ];

    protected $hidden = ['storage_path'];

    public function inspection(): BelongsTo
    {
        return $this->belongsTo(Inspection::class);
    }
}
