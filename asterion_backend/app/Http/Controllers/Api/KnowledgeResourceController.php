<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Contribution;
use App\Models\DocumentVersion;
use App\Models\KnowledgeResource;
use App\Models\Project;
use App\Models\ReviewDecision;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class KnowledgeResourceController extends Controller
{
    public function index(Request $request)
    {
        abort_unless($request->user()->can('documents.view'), 403);
        $query = KnowledgeResource::query()
            ->with([
                'project:id,name,code,project_manager_id',
                'currentVersion:id,resource_id,version_number,variant_region,original_file_name,status,submitted_by',
                'currentVersion.contribution:id,document_version_id,effective_from,withdrawn_at',
                'versions:id,resource_id,version_number,variant_region,original_file_name,status,submitted_by,summary,variant_of_version_id,resolution_rationale',
                'versions.submitter:id,name',
                'versions.contribution:id,document_version_id,contributor_id,source_organisation,effective_from,withdrawn_at,withdrawal_reason',
                'versions.contribution.contributor:id,name',
                'versions.reviews:id,document_version_id,reviewer_id,outcome,comment,is_steward_resolution',
                'versions.reviews.reviewer:id,name',
            ]);

        $this->applyProjectAccess($query, $request->user());
        $query->where(function (Builder $builder) {
            $builder->whereNull('current_version_id')
                ->orWhereHas('currentVersion.contribution', fn (Builder $contributions) => $contributions
                    ->whereNull('effective_from')
                    ->orWhere('effective_from', '>', now()));
        });

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function (Builder $builder) use ($search) {
                $builder->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('versions', fn (Builder $versions) => $versions
                        ->where('summary', 'like', "%{$search}%")
                        ->orWhere('variant_region', 'like', "%{$search}%"));
            });
        }

        return $query->orderByDesc('updated_at')->paginate(20);
    }

    public function store(Request $request)
    {
        abort_unless($request->user()->can('documents.upload'), 403);
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'summary' => ['nullable', 'string', 'max:5000'],
            'variant_region' => ['nullable', 'string', 'max:120'],
            'file' => ['required', 'file', 'extensions:pdf,doc,docx', 'max:10240'],
        ]);

        $project = Project::findOrFail($data['project_id']);
        $this->authorizeProject($request, $project, true);

        $file = $request->file('file');
        $path = $file->store('knowledge/resources', 'local');
        $resource = DB::transaction(function () use ($data, $file, $path, $project, $request) {
            $resource = KnowledgeResource::create([
                'project_id' => $project->id,
                'created_by' => $request->user()->id,
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
            ]);

            $version = $this->createVersion($resource, $file, $path, $data, $request->user()->id, 1);
            $this->createContribution($resource, $version, $request->user()->id, $request->user()->name);
            $this->logKnowledgeAction($resource, $version, $request->user()->id, 'RESOURCE_CREATED', [
                'title' => $resource->title,
            ]);

            return $resource;
        });

        return response()->json(
            $resource->load($this->resourceRelations()),
            201
        );
    }

    public function storeRevision(Request $request, KnowledgeResource $resource)
    {
        abort_unless($request->user()->can('documents.upload'), 403);
        $this->authorizeRevision($request, $resource);

        $data = $request->validate([
            'summary' => ['required', 'string', 'max:5000'],
            'variant_region' => ['nullable', 'string', 'max:120'],
            'variant_of_version_id' => [
                'nullable',
                'integer',
                Rule::exists('document_versions', 'id')->where('resource_id', $resource->id),
            ],
            'file' => ['required', 'file', 'extensions:pdf,doc,docx', 'max:10240'],
        ]);

        abort_if(
            $resource->contributions()
                ->whereNotNull('effective_from')
                ->where('effective_from', '<=', now())
                ->exists(),
            409,
            'This resource has a withdrawn contribution and cannot accept revisions.'
        );

        $file = $request->file('file');
        $path = $file->store("knowledge/resources/{$resource->id}", 'local');
        $version = DB::transaction(function () use ($resource, $file, $path, $data, $request) {
            $lockedResource = KnowledgeResource::query()->lockForUpdate()->findOrFail($resource->id);
            $number = (int) $lockedResource->versions()->max('version_number') + 1;
            $version = $this->createVersion($lockedResource, $file, $path, $data, $request->user()->id, $number);
            $this->createContribution($lockedResource, $version, $request->user()->id, $request->user()->name);
            $this->logKnowledgeAction($lockedResource, $version, $request->user()->id, 'REVISION_SUBMITTED', [
                'version_number' => $number,
                'summary' => $version->summary,
            ]);

            return $version;
        });

        return response()->json(
            $resource->fresh()->load($this->resourceRelations()),
            201
        );
    }

    public function review(Request $request, KnowledgeResource $resource, DocumentVersion $version)
    {
        abort_unless($version->resource_id === $resource->id, 404);
        $this->authorizeProject($request, $resource->project, false, $resource);
        abort_unless($request->user()->can('documents.review'), 403);

        $data = $request->validate([
            'outcome' => ['required', Rule::in(['APPROVE', 'REJECT'])],
            'comment' => ['nullable', 'string', 'max:3000'],
        ]);

        $result = DB::transaction(function () use ($request, $resource, $version, $data) {
            $lockedVersion = DocumentVersion::query()->lockForUpdate()->findOrFail($version->id);
            abort_unless($lockedVersion->status === 'PENDING', 409, 'This version is no longer awaiting review.');
            abort_if(
                $lockedVersion->submitted_by === $request->user()->id,
                403,
                'Contributors cannot review their own version.'
            );
            abort_if(
                $lockedVersion->reviews()->where('reviewer_id', $request->user()->id)->exists(),
                409,
                'You have already reviewed this version.'
            );

            $decision = ReviewDecision::create([
                'document_version_id' => $lockedVersion->id,
                'reviewer_id' => $request->user()->id,
                'outcome' => $data['outcome'],
                'comment' => $data['comment'] ?? null,
            ]);

            $decisions = $lockedVersion->reviews()->where('is_steward_resolution', false)->get();
            if ($decisions->count() >= 2) {
                $outcomes = $decisions->pluck('outcome')->unique();
                if ($outcomes->count() > 1) {
                    $lockedVersion->status = 'CONFLICT';
                } else {
                    $lockedVersion->status = $decisions->first()->outcome === 'APPROVE'
                        ? 'APPROVED'
                        : 'REJECTED';
                    if ($lockedVersion->status === 'APPROVED') {
                        $resource->update(['current_version_id' => $lockedVersion->id]);
                    }
                }
                $lockedVersion->save();
            }

            $this->logKnowledgeAction($resource, $lockedVersion, $request->user()->id, 'REVIEW_RECORDED', [
                'outcome' => $decision->outcome,
                'status' => $lockedVersion->status,
            ]);

            return $lockedVersion->load(['reviews.reviewer:id,name']);
        });

        return response()->json([
            'message' => $result->status === 'PENDING'
                ? 'Review recorded. A second independent review is required.'
                : 'Review recorded.',
            'version' => $result,
        ]);
    }

    public function resolveConflict(Request $request, KnowledgeResource $resource, DocumentVersion $version)
    {
        abort_unless($version->resource_id === $resource->id, 404);
        $this->authorizeProject($request, $resource->project, false, $resource);
        abort_unless($request->user()->can('documents.resolve'), 403);

        $data = $request->validate([
            'outcome' => ['required', Rule::in(['APPROVE', 'REJECT'])],
            'rationale' => ['required', 'string', 'min:10', 'max:3000'],
        ]);

        $result = DB::transaction(function () use ($request, $resource, $version, $data) {
            $lockedVersion = DocumentVersion::query()->lockForUpdate()->findOrFail($version->id);
            abort_unless($lockedVersion->status === 'CONFLICT', 409, 'This version has no open review conflict.');

            ReviewDecision::create([
                'document_version_id' => $lockedVersion->id,
                'reviewer_id' => $request->user()->id,
                'outcome' => $data['outcome'],
                'comment' => $data['rationale'],
                'is_steward_resolution' => true,
            ]);

            $lockedVersion->update([
                'status' => $data['outcome'] === 'APPROVE' ? 'APPROVED' : 'REJECTED',
                'resolved_by' => $request->user()->id,
                'resolution_rationale' => $data['rationale'],
            ]);
            if ($lockedVersion->status === 'APPROVED') {
                $resource->update(['current_version_id' => $lockedVersion->id]);
            }

            $this->logKnowledgeAction($resource, $lockedVersion, $request->user()->id, 'REVIEW_CONFLICT_RESOLVED', [
                'outcome' => $data['outcome'],
                'rationale' => $data['rationale'],
            ]);

            return $lockedVersion->load(['reviews.reviewer:id,name']);
        });

        return response()->json(['message' => 'Review conflict resolved.', 'version' => $result]);
    }

    public function withdrawContribution(Request $request, KnowledgeResource $resource, Contribution $contribution)
    {
        abort_unless($contribution->resource_id === $resource->id, 404);
        $this->authorizeProject($request, $resource->project, false, $resource);
        abort_unless($request->user()->can('documents.withdraw'), 403);

        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:3000'],
            'effective_from' => ['nullable', 'date', 'after_or_equal:today'],
        ]);

        if ($contribution->effective_from && $contribution->effective_from->isPast()) {
            return response()->json(['message' => 'This contribution has already been withdrawn.'], 409);
        }

        $effectiveFrom = isset($data['effective_from'])
            ? \Illuminate\Support\Carbon::parse($data['effective_from'])->startOfDay()
            : now();

        DB::transaction(function () use ($request, $resource, $contribution, $data, $effectiveFrom) {
            $contribution->update([
                'effective_from' => $effectiveFrom,
                'withdrawn_at' => now(),
                'withdrawal_reason' => $data['reason'],
            ]);

            $version = DocumentVersion::findOrFail($contribution->document_version_id);
            $this->logKnowledgeAction($resource, $version, $request->user()->id, 'CONTRIBUTION_WITHDRAWN', [
                'contribution_id' => $contribution->id,
                'reason' => $data['reason'],
                'effective_from' => $effectiveFrom->toIso8601String(),
            ]);
        });

        return response()->json(['message' => 'Contribution withdrawal recorded. Historical records were retained.']);
    }

    public function download(Request $request, KnowledgeResource $resource, DocumentVersion $version)
    {
        abort_unless($version->resource_id === $resource->id, 404);
        abort_unless($request->user()->can('documents.view'), 403);
        $this->authorizeProject($request, $resource->project, false, $resource);

        $contribution = $version->contribution;
        abort_if(
            $contribution?->effective_from && $contribution->effective_from->isPast(),
            404,
            'This contribution is no longer available for new use.'
        );
        abort_unless(Storage::disk('local')->exists($version->storage_path), 404, 'The stored document is unavailable.');

        return Storage::disk('local')->download($version->storage_path, $version->original_file_name);
    }

    private function createVersion(
        KnowledgeResource $resource,
        UploadedFile $file,
        string $path,
        array $data,
        int $userId,
        int $number
    ): DocumentVersion {
        return DocumentVersion::create([
            'resource_id' => $resource->id,
            'version_number' => $number,
            'variant_region' => $data['variant_region'] ?? null,
            'variant_of_version_id' => $data['variant_of_version_id'] ?? null,
            'original_file_name' => $file->getClientOriginalName(),
            'storage_path' => $path,
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'file_size' => $file->getSize(),
            'summary' => $data['summary'] ?? null,
            'submitted_by' => $userId,
            'status' => 'PENDING',
        ]);
    }

    private function createContribution(
        KnowledgeResource $resource,
        DocumentVersion $version,
        int $userId,
        string $organisation
    ): Contribution {
        return Contribution::create([
            'resource_id' => $resource->id,
            'document_version_id' => $version->id,
            'contributor_id' => $userId,
            'source_organisation' => $organisation,
        ]);
    }

    private function authorizeProject(
        Request $request,
        Project $project,
        bool $forCreate,
        ?KnowledgeResource $resource = null
    ): void {
        $user = $request->user();
        $isAdmin = $user->hasRole('admin');
        $ownsProject = $user->hasRole('project-manager')
            && (int) $project->project_manager_id === (int) $user->id;
        $isMember = $project->users()->whereKey($user->id)->exists();

        if ($isAdmin || $ownsProject) {
            return;
        }

        $allowedMemberRoles = $forCreate
            ? ['engineer', 'knowledge-steward']
            : ['engineer', 'knowledge-steward', 'knowledge-reviewer', 'project-manager'];
        if ($isMember && $user->hasAnyRole($allowedMemberRoles)) {
            return;
        }

        abort(403, 'You are not authorised to access this project resource.');
    }

    private function authorizeRevision(Request $request, KnowledgeResource $resource): void
    {
        $user = $request->user();
        $this->authorizeProject($request, $resource->project, false, $resource);
        $ownsProject = $user->hasRole('project-manager')
            && (int) $resource->project->project_manager_id === (int) $user->id;
        $isMember = $resource->project->users()->whereKey($user->id)->exists();

        if (
            $user->hasRole('admin')
            || $ownsProject
            || $isMember && $user->hasAnyRole(['engineer', 'knowledge-steward'])
        ) {
            return;
        }

        abort(403, 'You are not authorised to submit a revision for this resource.');
    }

    private function applyProjectAccess(Builder $query, object $user): void
    {
        if ($user->hasRole('admin')) {
            return;
        }

        if (! $user->hasAnyRole(['project-manager', 'engineer', 'knowledge-steward', 'knowledge-reviewer'])) {
            $query->whereRaw('1 = 0');
            return;
        }

        $query->whereHas('project', fn (Builder $projects) => $projects
            ->where('project_manager_id', $user->id)
            ->orWhereHas('users', fn (Builder $members) => $members->where('users.id', $user->id)));
    }

    private function resourceRelations(): array
    {
        return [
            'project:id,name,code,project_manager_id',
            'creator:id,name',
            'currentVersion:id,resource_id,version_number,variant_region,original_file_name,status,submitted_by',
            'currentVersion.contribution:id,document_version_id,effective_from,withdrawn_at',
            'versions:id,resource_id,version_number,variant_region,original_file_name,status,submitted_by,summary,variant_of_version_id,resolution_rationale',
            'versions.submitter:id,name',
            'versions.contribution:id,document_version_id,contributor_id,source_organisation,effective_from,withdrawn_at,withdrawal_reason',
            'versions.contribution.contributor:id,name',
            'versions.reviews:id,document_version_id,reviewer_id,outcome,comment,is_steward_resolution',
            'versions.reviews.reviewer:id,name',
        ];
    }

    private function logKnowledgeAction(
        KnowledgeResource $resource,
        DocumentVersion $version,
        int $actorId,
        string $action,
        array $details
    ): void {
        AuditLog::record([
            'project_id' => $resource->project_id,
            'actor_id' => $actorId,
            'resource_id' => $resource->id,
            'document_version_id' => $version->id,
            'action' => $action,
            'details' => $details,
        ]);
    }
}
