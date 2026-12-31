<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\SpecialistRequest;
use App\Models\Project;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use App\Models\AuditLog;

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

            $specialistRequest = DB::transaction(function () use ($data, $project, $user) {
                $specialistRequest = SpecialistRequest::create($data + ['status' => 'OPEN']);

                AuditLog::create([
                    'project_id' => $project->id,
                    'actor_id' => $user->id,
                    'specialist_request_id' => $specialistRequest->id,
                    'action' => 'REQUEST_CREATED',
                    'details' => [
                        'expertise' => $specialistRequest->expertise,
                        'starts_at' => $specialistRequest->starts_at,
                        'ends_at' => $specialistRequest->ends_at,
                    ],
                ]);

                return $specialistRequest;
            });

            return response()->json($specialistRequest, 201);
        } catch (ValidationException | HttpException $e) {
            throw $e;
        } catch (\Throwable $th) {
            Log::error('Specialist request failed', ['exception' => $th]);

            return response()->json(['message' => 'Something went wrong'], 500);
        }
    }
}
