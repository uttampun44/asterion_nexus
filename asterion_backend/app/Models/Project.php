<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    //
    protected $fillable = ['code', 'name', 'client_name', 'project_manager_id'];
}
