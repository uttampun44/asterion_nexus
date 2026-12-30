<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\SpecialistRequest;
use App\Models\Project;

class SpecialistRequestController extends Controller
{
    //


    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'project_id' => ['required', 'exists:projects,id'],
                'expertise'  => ['required', 'string', 'max:255'],
                'starts_at'  => ['required', 'date', 'after:now'],
                'ends_at'    => ['required', 'date', 'after:starts_at'],
            ]);

            $project = Project::findOrFail($data['project_id']);
            $user = $request->user();

            abort_unless(
                $user->hasRole('project-manager')
                    && $project->project_manager_id === $user->id,
                403
            );

            $specialistRequest = SpecialistRequest::create($data + ['status' => 'OPEN']);

            return response()->json($specialistRequest, 201);
        } catch (\Throwable $th) {
            return response()->json(['error' => $th->getMessage()], 400);
        }
    }
}
