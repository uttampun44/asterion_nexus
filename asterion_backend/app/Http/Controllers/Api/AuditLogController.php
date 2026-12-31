<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        return AuditLog::query()
            ->join('projects', 'audit_logs.project_id', '=', 'projects.id')
            ->join('users', 'audit_logs.actor_id', '=', 'users.id')
            ->where('projects.project_manager_id', $request->user()->id)
            ->orderByDesc('audit_logs.created_at')
            ->get([
                'audit_logs.id',
                'audit_logs.project_id',
                'audit_logs.actor_id',
                'audit_logs.specialist_request_id',
                'audit_logs.reservation_id',
                'audit_logs.action',
                'audit_logs.details',
                'audit_logs.created_at',
                'projects.name as project_name',
                'users.name as actor_name',
            ]);
    }
}
