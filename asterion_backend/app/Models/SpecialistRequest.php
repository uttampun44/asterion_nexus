<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SpecialistRequest extends Model
{
    //
    protected $fillable = ['project_id', 'expertise', 'starts_at', 'ends_at', 'status'];
}
