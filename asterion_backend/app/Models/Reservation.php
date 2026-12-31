<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reservation extends Model
{
    //
    protected $fillable = ['specialist_request_id', 'specialist_id', 'starts_at', 'ends_at', 'status', 'reason'];
}
