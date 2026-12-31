<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\User;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProjectMembershipController extends Controller
{
    public function index(Request $request, Project $project)
    {
        $this->authorizeManager($request, $project);

        return response()->json([
            'members' => $project->users()
                ->with('roles:id,name')
                ->orderBy('name')
                ->get(['users.id', 'users.name', 'users.email']),
            'available_users' => User::query()
                ->whereNotIn('id', $project->users()->select('users.id'))
                ->where('id', '!=', $project->project_manager_id)
                ->orderBy('name')
                ->get(['id', 'name', 'email']),
        ]);
    }

    public function store(Request $request, Project $project)
    {
        $this->authorizeManager($request, $project);
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        abort_if((int) $data['user_id'] === (int) $project->project_manager_id, 422, 'The project manager is already a project member.');

        DB::transaction(function () use ($request, $project, $data) {
            $project->users()->syncWithoutDetaching([
                $data['user_id'] => ['added_by' => $request->user()->id],
            ]);
            AuditLog::record([
                'project_id' => $project->id,
                'actor_id' => $request->user()->id,
                'subject_user_id' => $data['user_id'],
                'action' => 'PROJECT_MEMBER_ADDED',
                'details' => [],
            ]);
        });

        return response()->json([
            'message' => 'Project member added.',
            'members' => $project->users()->with('roles:id,name')->orderBy('name')->get(['users.id', 'users.name', 'users.email']),
        ], 201);
    }

    public function destroy(Request $request, Project $project, User $user)
    {
        $this->authorizeManager($request, $project);
        abort_if((int) $user->id === (int) $project->project_manager_id, 422, 'The project manager cannot be removed from their project.');
        abort_if(! $project->users()->whereKey($user->id)->exists(), 404, 'This user is not a project member.');

        $project->users()->detach($user->id);
        AuditLog::record([
            'project_id' => $project->id,
            'actor_id' => $request->user()->id,
            'subject_user_id' => $user->id,
            'action' => 'PROJECT_MEMBER_REMOVED',
            'details' => [],
        ]);

        return response()->json(['message' => 'Project member removed.']);
    }

    private function authorizeManager(Request $request, Project $project): void
    {
        $user = $request->user();
        abort_unless(
            $user->hasRole('admin')
                || $user->hasRole('project-manager')
                    && (int) $project->project_manager_id === (int) $user->id,
            403,
            'Only an administrator or the project manager can manage project membership.'
        );
    }
}
