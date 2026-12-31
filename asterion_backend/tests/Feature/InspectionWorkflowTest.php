<?php

use App\Models\Inspection;
use App\Models\InspectionCorrection;
use App\Models\Project;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    Storage::fake('local');
    $this->seed(PermissionSeeder::class);
});

function inspectionWorkflowUser(string $role): User
{
    $user = User::factory()->create();
    $user->assignRole(Role::findOrCreate($role, 'web'));

    return $user;
}

function inspectionFinding(string $description, string $outcome = 'OBSERVATION'): array
{
    return [
        'id' => (string) Illuminate\Support\Str::uuid(),
        'description' => $description,
        'outcome' => $outcome,
        'notes' => null,
    ];
}

test('signed inspections stay immutable and offline updates are retained as linked corrections', function () {
    $manager = inspectionWorkflowUser('project-manager');
    $engineer = inspectionWorkflowUser('engineer');
    $project = Project::create([
        'code' => 'INS-001',
        'name' => 'Inspection project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    $project->users()->attach($engineer->id, ['added_by' => $manager->id]);

    $inspection = $this->actingAs($engineer, 'sanctum')
        ->postJson("/api/v1/projects/{$project->id}/inspections", [
            'client_uuid' => (string) Illuminate\Support\Str::uuid(),
            'title' => 'Initial inspection',
            'inspection_date' => '2026-12-31',
            'site_location' => 'North Quay',
            'notes' => 'Original signed notes',
            'findings' => [inspectionFinding('Guardrail secure')],
        ])
        ->assertCreated()
        ->json('inspection');

    $this->actingAs($engineer, 'sanctum')
        ->post("/api/v1/inspections/{$inspection['id']}/sign", [
            'base_revision' => 1,
            'client_revision_uuid' => (string) Illuminate\Support\Str::uuid(),
            'client_name' => 'Client Representative',
            'client_organisation' => 'North Quay Ltd',
            'signature' => UploadedFile::fake()->create('signature.png', 10, 'image/png'),
        ])
        ->assertOk()
        ->assertJsonPath('inspection.status', 'SIGNED');

    $revisionUuid = (string) Illuminate\Support\Str::uuid();
    $this->actingAs($engineer, 'sanctum')
        ->patchJson("/api/v1/inspections/{$inspection['id']}", [
            'base_revision' => 1,
            'client_revision_uuid' => $revisionUuid,
            'title' => 'Offline edited inspection',
            'inspection_date' => '2026-12-31',
            'site_location' => 'North Quay',
            'notes' => 'Offline correction',
            'findings' => [inspectionFinding('Guardrail repaired', 'PASS')],
        ])
        ->assertStatus(409)
        ->assertJsonPath('message', 'Signed inspections are immutable. Your offline copy was preserved as a conflict.');

    $conflictId = \App\Models\InspectionSyncConflict::query()
        ->where('client_revision_uuid', $revisionUuid)
        ->value('id');

    $this->actingAs($engineer, 'sanctum')
        ->postJson("/api/v1/inspections/{$inspection['id']}/conflicts/{$conflictId}/resolve", [
            'resolution' => 'LINK_CORRECTION',
        ])
        ->assertOk()
        ->assertJsonPath('message', 'Conflict retained; the signed original was not changed.');

    expect(Inspection::findOrFail($inspection['id'])->notes)->toBe('Original signed notes')
        ->and(InspectionCorrection::where('source_conflict_id', $conflictId)->exists())->toBeTrue();
});

test('project access is required to view inspection details', function () {
    $manager = inspectionWorkflowUser('project-manager');
    $engineer = inspectionWorkflowUser('engineer');
    $outsider = inspectionWorkflowUser('engineer');
    $project = Project::create([
        'code' => 'INS-002',
        'name' => 'Private inspection project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    $project->users()->attach($engineer->id, ['added_by' => $manager->id]);

    $inspection = $this->actingAs($engineer, 'sanctum')
        ->postJson("/api/v1/projects/{$project->id}/inspections", [
            'client_uuid' => (string) Illuminate\Support\Str::uuid(),
            'title' => 'Private inspection',
            'inspection_date' => '2026-12-31',
            'findings' => [inspectionFinding('Valve inspected')],
        ])
        ->assertCreated()
        ->json('inspection.id');

    $this->actingAs($outsider, 'sanctum')
        ->getJson("/api/v1/inspections/{$inspection}")
        ->assertForbidden();
});
