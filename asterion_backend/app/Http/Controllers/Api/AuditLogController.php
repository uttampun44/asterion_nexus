<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Inspection;
use App\Models\Project;
use App\Support\AuditHash;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use ZipArchive;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        abort_unless($user->can('audit.view'), 403);
        $query = AuditLog::query()
            ->leftJoin('projects', 'audit_logs.project_id', '=', 'projects.id')
            ->join('users', 'audit_logs.actor_id', '=', 'users.id')
            ->orderByDesc('audit_logs.created_at')
            ->select([
                'audit_logs.id',
                'audit_logs.project_id',
                'audit_logs.resource_id',
                'audit_logs.document_version_id',
                'audit_logs.actor_id',
                'audit_logs.specialist_request_id',
                'audit_logs.reservation_id',
                'audit_logs.action',
                'audit_logs.details',
                'audit_logs.previous_hash',
                'audit_logs.entry_hash',
                'audit_logs.created_at',
                'projects.name as project_name',
                'audit_logs.subject_user_id',
                'users.name as actor_name',
            ]);

        if (! $user->hasRole('admin')) {
            $query->where(function ($scope) use ($user) {
                $scope->where('projects.project_manager_id', $user->id)
                    ->orWhereExists(function ($members) use ($user) {
                        $members->selectRaw('1')
                            ->from('project_user')
                            ->whereColumn('project_user.project_id', 'projects.id')
                            ->where('project_user.user_id', $user->id);
                    });
            });
        }

        if ($request->filled('project_id')) {
            $query->where('audit_logs.project_id', $request->integer('project_id'));
        }

        return $query->get();
    }

    public function verify(Request $request)
    {
        abort_unless($request->user()->hasRole('admin'), 403);
        return response()->json($this->verifyChain());
    }

    public function export(Request $request)
    {
        $data = $request->validate(['project_id' => ['required', 'integer', 'exists:projects,id']]);
        $project = Project::findOrFail($data['project_id']);
        $user = $request->user();
        abort_unless(
            $user->hasRole('admin')
                || $user->hasRole('project-manager')
                    && (int) $project->project_manager_id === (int) $user->id,
            403
        );
        abort_unless(class_exists(ZipArchive::class), 503, 'ZIP export is unavailable because the PHP zip extension is not enabled.');

        $archivePath = tempnam(sys_get_temp_dir(), 'asterion-evidence-');
        if ($archivePath === false) {
            throw new RuntimeException('Could not allocate a temporary evidence export.');
        }
        $zip = new ZipArchive();
        if ($zip->open($archivePath, ZipArchive::OVERWRITE) !== true) {
            @unlink($archivePath);
            throw new RuntimeException('Could not create the evidence export archive.');
        }

        $inspections = Inspection::query()
            ->where('project_id', $project->id)
            ->with(['evidence', 'corrections'])
            ->orderBy('id')
            ->get();
        $inspectionData = [];

        foreach ($inspections as $inspection) {
            $inspectionEntry = [
                'id' => $inspection->id,
                'client_uuid' => $inspection->client_uuid,
                'title' => $inspection->title,
                'inspection_date' => $inspection->inspection_date?->format('Y-m-d'),
                'site_location' => $inspection->site_location,
                'notes' => $inspection->notes,
                'findings' => $inspection->findings,
                'status' => $inspection->status,
                'signed_record_hash' => $inspection->signed_record_hash,
                'signed_at' => $inspection->signed_at?->toIso8601String(),
                'signature' => null,
                'evidence' => [],
                'corrections' => [],
            ];

            if ($inspection->signature_path && Storage::disk('local')->exists($inspection->signature_path)) {
                $signatureName = "inspections/{$inspection->id}/signature.png";
                $zip->addFile(Storage::disk('local')->path($inspection->signature_path), $signatureName);
                $inspectionEntry['signature'] = [
                    'path' => $signatureName,
                    'sha256' => $inspection->signature_sha256,
                ];
            }

            foreach ($inspection->evidence as $evidence) {
                $entryName = "evidence/{$inspection->id}/{$evidence->id}-" . $this->safeFileName($evidence->original_file_name);
                if (Storage::disk('local')->exists($evidence->storage_path)) {
                    $zip->addFile(Storage::disk('local')->path($evidence->storage_path), $entryName);
                }
                $inspectionEntry['evidence'][] = [
                    'id' => $evidence->id,
                    'original_file_name' => $evidence->original_file_name,
                    'path' => $entryName,
                    'sha256' => $evidence->sha256,
                ];
            }

            foreach ($inspection->corrections as $correction) {
                $correctionEntry = [
                    'id' => $correction->id,
                    'created_at' => $correction->created_at?->toIso8601String(),
                    'notes' => $correction->notes,
                    'findings' => $correction->findings,
                    'signature' => null,
                ];
                if ($correction->signature_path && Storage::disk('local')->exists($correction->signature_path)) {
                    $signatureName = "corrections/{$correction->id}/signature.png";
                    $zip->addFile(Storage::disk('local')->path($correction->signature_path), $signatureName);
                    $correctionEntry['signature'] = [
                        'path' => $signatureName,
                        'sha256' => $correction->signature_sha256,
                    ];
                }
                $inspectionEntry['corrections'][] = $correctionEntry;
            }

            $inspectionData[] = $inspectionEntry;
        }

        $manifest = [
            'project' => ['id' => $project->id, 'code' => $project->code, 'name' => $project->name],
            'exported_at' => now()->toIso8601String(),
            'audit_chain' => $this->verifyChain(),
            'audit_events' => AuditLog::query()->where('project_id', $project->id)->orderBy('id')->get(),
            'inspections' => $inspectionData,
        ];
        $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        $zip->close();

        return response()->download($archivePath, "project-{$project->code}-evidence.zip")->deleteFileAfterSend(true);
    }

    private function verifyChain(): array
    {
        $key = (string) config('app.key');
        if ($key === '') {
            throw new RuntimeException('APP_KEY must be configured to verify the audit chain.');
        }

        $previousHash = null;
        $lastId = null;
        foreach (AuditLog::query()->orderBy('id')->get() as $event) {
            if ($event->previous_hash !== $previousHash) {
                return ['valid' => false, 'broken_at' => $event->id, 'reason' => 'previous_hash_mismatch'];
            }
            $expectedHash = AuditHash::compute($previousHash, $event->hashPayload(), $key);
            if (! is_string($event->entry_hash) || ! hash_equals($expectedHash, $event->entry_hash)) {
                return ['valid' => false, 'broken_at' => $event->id, 'reason' => 'entry_hash_mismatch'];
            }
            $previousHash = $event->entry_hash;
            $lastId = $event->id;
        }

        $head = DB::table('audit_log_chain_heads')->where('id', 1)->first();
        $validHead = $head
            && $head->last_audit_id == $lastId
            && $head->last_hash === $previousHash;

        return [
            'valid' => (bool) $validHead,
            'broken_at' => $validHead ? null : $lastId,
            'reason' => $validHead ? null : 'chain_head_mismatch',
            'entries_checked' => AuditLog::count(),
        ];
    }

    private function safeFileName(string $name): string
    {
        return basename(str_replace('\\', '/', $name));
    }
}
