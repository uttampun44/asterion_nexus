<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Inspection;
use App\Models\InspectionCorrection;
use App\Models\InspectionEvidence;
use App\Models\InspectionSyncConflict;
use App\Models\Project;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class InspectionController extends Controller
{
    public function show(Request $request, Inspection $inspection)
    {
        $this->authorizeProject($request, $inspection->project, 'inspections.view');

        return response()->json(['inspection' => $inspection->load($this->inspectionRelations())]);
    }

    public function index(Request $request)
    {
        $user = $request->user();
        abort_unless($user->hasAnyRole(['admin', 'engineer', 'project-manager', 'knowledge-steward']), 403);
        $query = Inspection::query()->with([
            'project:id,name,code,project_manager_id',
            'creator:id,name',
            'signer:id,name',
            'evidence:id,client_uuid,inspection_id,uploaded_by,original_file_name,mime_type,file_size,sha256,created_at',
            'conflicts:id,inspection_id,client_revision_uuid,base_revision,status,resolved_by,resolution,created_at',
            'corrections:id,client_uuid,inspection_id,source_conflict_id,created_by,notes,findings,signature_sha256,created_at',
        ]);

        if (! $user->hasRole('admin')) {
            $query->whereHas('project', fn (Builder $projects) => $projects
                ->where('project_manager_id', $user->id)
                ->orWhereHas('users', fn (Builder $members) => $members->where('users.id', $user->id)));
        }

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->integer('project_id'));
        }

        return $query->orderByDesc('inspection_date')->orderByDesc('id')->paginate(30);
    }

    public function store(Request $request, Project $project)
    {
        $this->authorizeProject($request, $project, 'inspections.create');
        $data = $request->validate($this->inspectionRules(true));
        $existing = Inspection::query()->where('client_uuid', $data['client_uuid'])->first();

        if ($existing) {
            abort_unless(
                (int) $existing->project_id === (int) $project->id
                    && (int) $existing->created_by === (int) $request->user()->id,
                409,
                'This client identifier is already in use.'
            );

            return response()->json(['inspection' => $existing->load($this->inspectionRelations())]);
        }

        $inspection = Inspection::create($data + [
            'project_id' => $project->id,
            'created_by' => $request->user()->id,
            'status' => 'DRAFT',
            'revision' => 1,
        ]);

        AuditLog::record([
            'project_id' => $project->id,
            'actor_id' => $request->user()->id,
            'action' => 'INSPECTION_DRAFT_CREATED',
            'details' => ['inspection_id' => $inspection->id, 'client_uuid' => $inspection->client_uuid],
        ]);

        return response()->json(['inspection' => $inspection->load($this->inspectionRelations())], 201);
    }

    public function update(Request $request, Inspection $inspection)
    {
        $this->authorizeProject($request, $inspection->project, 'inspections.edit');
        $data = $request->validate($this->inspectionRules(false));
        abort_unless(isset($data['base_revision'], $data['client_revision_uuid']), 422);

        $result = DB::transaction(function () use ($inspection, $request, $data) {
            $locked = Inspection::query()->lockForUpdate()->findOrFail($inspection->id);
            if ($locked->status !== 'DRAFT' || $data['base_revision'] !== $locked->revision) {
                return [
                    'conflict' => $this->recordConflict($locked, $request, $data),
                    'inspection' => $locked->load($this->inspectionRelations()),
                ];
            }

            $locked->update($this->inspectionContent($data) + ['revision' => $locked->revision + 1]);
            AuditLog::record([
                'project_id' => $locked->project_id,
                'actor_id' => $request->user()->id,
                'action' => 'INSPECTION_DRAFT_UPDATED',
                'details' => ['inspection_id' => $locked->id, 'revision' => $locked->revision],
            ]);

            return ['inspection' => $locked->fresh()->load($this->inspectionRelations())];
        });

        if (isset($result['conflict'])) {
            return response()->json([
                'message' => $result['inspection']->status === 'SIGNED'
                    ? 'Signed inspections are immutable. Your offline copy was preserved as a conflict.'
                    : 'The inspection changed on the server. Your offline copy was preserved as a conflict.',
                'conflict' => $result['conflict'],
                'server_snapshot' => $result['inspection'],
            ], 409);
        }

        return response()->json(['inspection' => $result['inspection']]);
    }

    public function uploadEvidence(Request $request, Inspection $inspection)
    {
        $this->authorizeProject($request, $inspection->project, 'inspections.edit');
        $data = $request->validate([
            'client_uuid' => ['required', 'uuid'],
            'file' => ['required', 'file', 'extensions:jpg,jpeg,png,pdf', 'max:10240'],
        ]);

        $existing = InspectionEvidence::query()->where('client_uuid', $data['client_uuid'])->first();
        if ($existing) {
            abort_unless($existing->inspection_id === $inspection->id, 409, 'This evidence identifier is already in use.');
            return response()->json(['evidence' => $existing]);
        }

        /** @var UploadedFile $file */
        $file = $request->file('file');
        $evidence = DB::transaction(function () use ($file, $data, $inspection, $request) {
            $locked = Inspection::query()->lockForUpdate()->findOrFail($inspection->id);
            if ($locked->status !== 'DRAFT') {
                return null;
            }

            $path = $file->store("inspections/{$locked->id}/evidence", 'local');
            $evidence = InspectionEvidence::create([
                'client_uuid' => $data['client_uuid'],
                'inspection_id' => $locked->id,
                'uploaded_by' => $request->user()->id,
                'original_file_name' => $file->getClientOriginalName(),
                'storage_path' => $path,
                'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                'file_size' => $file->getSize(),
                'sha256' => hash_file('sha256', Storage::disk('local')->path($path)),
            ]);
            $locked->increment('revision');

            AuditLog::record([
                'project_id' => $locked->project_id,
                'actor_id' => $request->user()->id,
                'action' => 'INSPECTION_EVIDENCE_ADDED',
                'details' => ['inspection_id' => $locked->id, 'evidence_id' => $evidence->id, 'sha256' => $evidence->sha256],
            ]);

            return $evidence;
        });
        abort_if($evidence === null, 409, 'Signed inspection evidence cannot be changed.');

        return response()->json(['evidence' => $evidence], 201);
    }

    public function sign(Request $request, Inspection $inspection)
    {
        $this->authorizeProject($request, $inspection->project, 'inspections.sign');
        $data = $request->validate([
            'base_revision' => ['required', 'integer', 'min:1'],
            'client_revision_uuid' => ['required', 'uuid'],
            'client_name' => ['required', 'string', 'max:255'],
            'client_organisation' => ['required', 'string', 'max:255'],
            'signature' => ['required', 'file', 'extensions:png', 'max:2048'],
        ]);
        /** @var UploadedFile $signature */
        $signature = $request->file('signature');
        $signatureHash = hash_file('sha256', $signature->getRealPath());

        $result = DB::transaction(function () use ($request, $inspection, $data, $signature, $signatureHash) {
            $locked = Inspection::query()->lockForUpdate()->findOrFail($inspection->id);
            if ($locked->status === 'SIGNED') {
                if (
                    hash_equals((string) $locked->signature_sha256, $signatureHash)
                    && $locked->client_name === $data['client_name']
                    && $locked->client_organisation === $data['client_organisation']
                ) {
                    return ['inspection' => $locked->load($this->inspectionRelations())];
                }

                return [
                    'conflict' => $this->recordConflict($locked, $request, $data),
                    'inspection' => $locked->load($this->inspectionRelations()),
                    'message' => 'A signed inspection cannot be replaced. The new sign-off was preserved as a conflict.',
                ];
            }

            if ($locked->revision !== $data['base_revision']) {
                return [
                    'conflict' => $this->recordConflict($locked, $request, $data),
                    'inspection' => $locked->load($this->inspectionRelations()),
                    'message' => 'The inspection changed before sign-off. The sign-off request was preserved as a conflict.',
                ];
            }

            $path = $signature->store("inspections/{$locked->id}/signature", 'local');
            $signedAt = now();
            $snapshot = [
                'client_uuid' => $locked->client_uuid,
                'project_id' => $locked->project_id,
                'title' => $locked->title,
                'inspection_date' => $locked->inspection_date?->format('Y-m-d'),
                'site_location' => $locked->site_location,
                'notes' => $locked->notes,
                'findings' => $locked->findings,
                'evidence_hashes' => $locked->evidence()->orderBy('sha256')->pluck('sha256')->all(),
                'client_name' => $data['client_name'],
                'client_organisation' => $data['client_organisation'],
                'signature_sha256' => $signatureHash,
                'signed_by' => $request->user()->id,
                'signed_at' => $signedAt->format('Y-m-d H:i:s'),
            ];
            $recordHash = hash('sha256', json_encode($snapshot, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
            $locked->update([
                'client_name' => $data['client_name'],
                'client_organisation' => $data['client_organisation'],
                'signature_path' => $path,
                'signature_sha256' => $signatureHash,
                'signed_by' => $request->user()->id,
                'signed_at' => $signedAt,
                'signed_record_hash' => $recordHash,
                'status' => 'SIGNED',
                'revision' => $locked->revision + 1,
            ]);

            AuditLog::record([
                'project_id' => $locked->project_id,
                'actor_id' => $request->user()->id,
                'action' => 'INSPECTION_CLIENT_SIGNED',
                'details' => [
                    'inspection_id' => $locked->id,
                    'signed_record_hash' => $recordHash,
                    'signature_sha256' => $signatureHash,
                    'client_name' => $data['client_name'],
                    'client_organisation' => $data['client_organisation'],
                ],
            ]);

            return ['inspection' => $locked->fresh()->load($this->inspectionRelations())];
        });

        if (isset($result['conflict'])) {
            return response()->json([
                'message' => $result['message'],
                'conflict' => $result['conflict'],
                'server_snapshot' => $result['inspection'],
            ], 409);
        }

        return response()->json(['inspection' => $result['inspection']]);
    }

    public function resolveConflict(Request $request, Inspection $inspection, InspectionSyncConflict $conflict)
    {
        abort_unless($conflict->inspection_id === $inspection->id, 404);
        $data = $request->validate([
            'resolution' => ['required', Rule::in(['KEEP_SIGNED_ORIGINAL', 'LINK_CORRECTION'])],
        ]);
        $this->authorizeProject(
            $request,
            $inspection->project,
            $data['resolution'] === 'LINK_CORRECTION' ? 'inspections.edit' : 'inspections.resolve_sync'
        );
        abort_unless($conflict->status === 'OPEN', 409, 'This conflict has already been resolved.');
        abort_unless($inspection->status === 'SIGNED', 409, 'Only a signed inspection can be resolved as a linked correction.');

        $correction = DB::transaction(function () use ($request, $inspection, $conflict, $data) {
            $correction = null;
            if ($data['resolution'] === 'LINK_CORRECTION') {
                $payload = $conflict->submitted_payload;
                $correction = InspectionCorrection::create([
                    'client_uuid' => (string) Str::uuid(),
                    'inspection_id' => $inspection->id,
                    'source_conflict_id' => $conflict->id,
                    'created_by' => $request->user()->id,
                    'notes' => $payload['notes'] ?? 'Correction linked from an offline sync conflict.',
                    'findings' => $payload['findings'] ?? [],
                    'signature_path' => $conflict->signature_path,
                    'signature_sha256' => $conflict->signature_sha256,
                ]);
            }

            $conflict->update([
                'status' => 'RESOLVED',
                'resolved_by' => $request->user()->id,
                'resolution' => $data['resolution'],
            ]);
            AuditLog::record([
                'project_id' => $inspection->project_id,
                'actor_id' => $request->user()->id,
                'action' => 'INSPECTION_SYNC_CONFLICT_RESOLVED',
                'details' => [
                    'inspection_id' => $inspection->id,
                    'conflict_id' => $conflict->id,
                    'resolution' => $data['resolution'],
                    'correction_id' => $correction?->id,
                ],
            ]);

            return $correction;
        });

        return response()->json([
            'message' => 'Conflict retained; the signed original was not changed.',
            'correction' => $correction,
        ]);
    }

    public function createCorrection(Request $request, Inspection $inspection)
    {
        $this->authorizeProject($request, $inspection->project, 'inspections.edit');
        abort_unless($inspection->status === 'SIGNED', 409, 'Corrections can only be appended to a signed inspection.');
        $data = $request->validate([
            'client_uuid' => ['required', 'uuid'],
            'notes' => ['required', 'string', 'min:3', 'max:10000'],
            'findings' => ['required', 'array', 'max:200'],
            'findings.*.id' => ['required', 'uuid'],
            'findings.*.description' => ['required', 'string', 'max:2000'],
            'findings.*.outcome' => ['required', Rule::in(['PASS', 'FAIL', 'OBSERVATION', 'NOT_APPLICABLE'])],
            'findings.*.notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $existing = InspectionCorrection::where('client_uuid', $data['client_uuid'])->first();
        if ($existing) {
            abort_unless($existing->inspection_id === $inspection->id, 409, 'This correction identifier is already in use.');
            return response()->json(['correction' => $existing]);
        }

        $correction = DB::transaction(function () use ($request, $inspection, $data) {
            $correction = InspectionCorrection::create($data + [
                'inspection_id' => $inspection->id,
                'created_by' => $request->user()->id,
            ]);
            AuditLog::record([
                'project_id' => $inspection->project_id,
                'actor_id' => $request->user()->id,
                'action' => 'INSPECTION_CORRECTION_APPENDED',
                'details' => [
                    'inspection_id' => $inspection->id,
                    'correction_id' => $correction->id,
                    'signed_record_hash' => $inspection->signed_record_hash,
                ],
            ]);

            return $correction;
        });

        return response()->json(['correction' => $correction], 201);
    }

    public function downloadEvidence(Request $request, Inspection $inspection, InspectionEvidence $evidence)
    {
        abort_unless($evidence->inspection_id === $inspection->id, 404);
        $this->authorizeProject($request, $inspection->project, 'inspections.view');
        abort_unless(Storage::disk('local')->exists($evidence->storage_path), 404, 'Evidence file is unavailable.');

        return Storage::disk('local')->download($evidence->storage_path, $evidence->original_file_name);
    }

    public function downloadSignature(Request $request, Inspection $inspection)
    {
        $this->authorizeProject($request, $inspection->project, 'inspections.view');
        abort_unless($inspection->signature_path && Storage::disk('local')->exists($inspection->signature_path), 404);

        return Storage::disk('local')->download($inspection->signature_path, "inspection-{$inspection->id}-signature.png");
    }

    private function authorizeProject(Request $request, Project $project, string $permission): void
    {
        $user = $request->user();
        $allowedRoles = match ($permission) {
            'inspections.view' => ['admin', 'engineer', 'project-manager', 'knowledge-steward'],
            'inspections.create', 'inspections.edit', 'inspections.sign' => ['admin', 'engineer', 'project-manager'],
            'inspections.resolve_sync' => ['admin', 'project-manager'],
            default => [],
        };
        abort_unless($user->hasAnyRole($allowedRoles), 403);
        abort_unless(
            $user->hasRole('admin')
                || (int) $project->project_manager_id === (int) $user->id
                || $project->users()->whereKey($user->id)->exists(),
            403,
            'You are not a member of this project.'
        );
    }

    private function inspectionRules(bool $creating): array
    {
        return [
            'client_uuid' => [$creating ? 'required' : 'sometimes', 'uuid'],
            'title' => ['required', 'string', 'max:255'],
            'inspection_date' => ['required', 'date'],
            'site_location' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'findings' => ['required', 'array', 'max:200'],
            'findings.*.id' => ['required', 'uuid'],
            'findings.*.description' => ['required', 'string', 'max:2000'],
            'findings.*.outcome' => ['required', Rule::in(['PASS', 'FAIL', 'OBSERVATION', 'NOT_APPLICABLE'])],
            'findings.*.notes' => ['nullable', 'string', 'max:2000'],
            'base_revision' => [$creating ? 'prohibited' : 'required', 'integer', 'min:1'],
            'client_revision_uuid' => [$creating ? 'prohibited' : 'required', 'uuid'],
        ];
    }

    private function inspectionContent(array $data): array
    {
        return [
            'title' => $data['title'],
            'inspection_date' => $data['inspection_date'],
            'site_location' => $data['site_location'] ?? null,
            'notes' => $data['notes'] ?? null,
            'findings' => $data['findings'],
        ];
    }

    private function recordConflict(Inspection $inspection, Request $request, array $data): InspectionSyncConflict
    {
        $revisionUuid = $data['client_revision_uuid'] ?? (string) Str::uuid();
        $existing = InspectionSyncConflict::query()
            ->where('inspection_id', $inspection->id)
            ->where('client_revision_uuid', $revisionUuid)
            ->first();
        $signature = $request->file('signature');
        if ($existing) {
            if ($signature && ! $existing->signature_path) {
                $existing->update([
                    'signature_path' => $signature->store("inspections/{$inspection->id}/conflicts", 'local'),
                    'signature_sha256' => hash_file('sha256', $signature->getRealPath()),
                ]);
            }
            return $existing;
        }

        $signaturePath = $signature?->store("inspections/{$inspection->id}/conflicts", 'local');
        $signatureHash = $signature
            ? hash_file('sha256', $signature->getRealPath())
            : null;

        return DB::transaction(function () use ($inspection, $request, $data, $revisionUuid, $signaturePath, $signatureHash) {
            $conflict = InspectionSyncConflict::firstOrCreate(
                [
                    'inspection_id' => $inspection->id,
                    'client_revision_uuid' => $revisionUuid,
                ],
                [
                    'base_revision' => $data['base_revision'] ?? null,
                    'submitted_payload' => $data,
                    'server_snapshot' => $inspection->only([
                        'id',
                        'client_uuid',
                        'project_id',
                        'title',
                        'inspection_date',
                        'site_location',
                        'notes',
                        'findings',
                        'status',
                        'revision',
                        'client_name',
                        'client_organisation',
                        'signed_at',
                        'signed_record_hash',
                    ]),
                    'signature_path' => $signaturePath,
                    'signature_sha256' => $signatureHash,
                ]
            );

            AuditLog::record([
                'project_id' => $inspection->project_id,
                'actor_id' => $request->user()->id,
                'action' => 'INSPECTION_SYNC_CONFLICT_DETECTED',
                'details' => ['inspection_id' => $inspection->id, 'conflict_id' => $conflict->id],
            ]);

            return $conflict;
        });
    }

    private function inspectionRelations(): array
    {
        return [
            'project:id,name,code',
            'creator:id,name',
            'signer:id,name',
            'evidence:id,client_uuid,inspection_id,uploaded_by,original_file_name,mime_type,file_size,sha256,created_at',
            'conflicts:id,inspection_id,client_revision_uuid,base_revision,status,resolved_by,resolution,created_at',
            'corrections:id,client_uuid,inspection_id,source_conflict_id,created_by,notes,findings,signature_sha256,created_at',
        ];
    }
}
