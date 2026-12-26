<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Specialist extends Model
{
    //
    protected $fillable = ['staff_id', 'name', 'expertise'];

     public function certifications()
    {
        return $this->hasMany(Certification::class);
    }
}
