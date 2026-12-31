<?php

use App\Models\KnowledgeResource;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Database\Seeders\PermissionSeeder;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(PermissionSeeder::class);
});

function knowledgeUser(string $name, string $role): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->assignRole(Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']));

    return $user;
}

function knowledgeProject(User $manager): Project
{
    return Project::create([
        'code' => fake()->unique()->bothify('KM-###'),
        'name' => 'Knowledge test project',
        'client_name' => 'Test client',
        'project_manager_id' => $manager->id,
    ]);
}

function knowledgePdf(): UploadedFile
{
    return UploadedFile::fake()->createWithContent('guidance.pdf', "%PDF-1.4\nKnowledge guidance");
}

function submitKnowledgeResource(User $contributor, Project $project): int
{
    return test()->actingAs($contributor, 'sanctum')
        ->post('/api/v1/resources', [
            'project_id' => $project->id,
            'title' => 'Site guidance',
            'description' => 'Approved field guidance',
            'summary' => 'Initial controlled version',
            'file' => knowledgePdf(),
        ])
        ->assertCreated()
        ->json('versions.0.id');
}

test('independent review decisions create a conflict that only a steward can resolve', function () {
    Storage::fake('local');
    $manager = knowledgeUser('Project Manager', 'project-manager');
    $contributor = knowledgeUser('Engineer', 'engineer');
    $project = knowledgeProject($manager);
    $reviewerOne = knowledgeUser('Reviewer One', 'knowledge-reviewer');
    $reviewerTwo = knowledgeUser('Reviewer Two', 'knowledge-reviewer');
    $steward = knowledgeUser('Steward', 'knowledge-steward');
    $project->users()->attach([$contributor->id, $reviewerOne->id, $reviewerTwo->id, $steward->id]);
    $versionId = submitKnowledgeResource($contributor, $project);
    $resource = KnowledgeResource::firstOrFail();

    $this->actingAs($manager, 'sanctum')
        ->post("/api/v1/resources/{$resource->id}/versions/{$versionId}/reviews", [
            'outcome' => 'APPROVE',
        ])->assertForbidden();

    $this->actingAs($reviewerOne, 'sanctum')
        ->post("/api/v1/resources/{$resource->id}/versions/{$versionId}/reviews", [
            'outcome' => 'APPROVE',
        ])->assertOk()->assertJsonPath('version.status', 'PENDING');

    $this->actingAs($reviewerTwo, 'sanctum')
        ->post("/api/v1/resources/{$resource->id}/versions/{$versionId}/reviews", [
            'outcome' => 'REJECT',
        ])->assertOk()->assertJsonPath('version.status', 'CONFLICT');

    expect($resource->fresh()->current_version_id)->toBeNull();

    $this->actingAs($steward, 'sanctum')
        ->post("/api/v1/resources/{$resource->id}/versions/{$versionId}/resolve", [
            'outcome' => 'APPROVE',
            'rationale' => 'The approving review is supported by the current specification.',
        ])->assertOk()->assertJsonPath('version.status', 'APPROVED');

    expect($resource->fresh()->current_version_id)->toBe($versionId);
});

test('a PDF with an unrecognized detected MIME type is accepted by its supported extension', function () {
    Storage::fake('local');
    $manager = knowledgeUser('Project Manager', 'project-manager');
    $contributor = knowledgeUser('Engineer', 'engineer');
    $project = knowledgeProject($manager);
    $project->users()->attach($contributor->id);

    $this->actingAs($contributor, 'sanctum')
        ->post('/api/v1/resources', [
            'project_id' => $project->id,
            'title' => 'Uploaded PDF',
            'file' => UploadedFile::fake()->create('guidance.pdf', 20, 'application/octet-stream'),
        ])
        ->assertCreated();
});

test('withdrawing a contribution hides it from discovery but retains its history', function () {
    Storage::fake('local');
    $manager = knowledgeUser('Project Manager', 'project-manager');
    $contributor = knowledgeUser('Engineer', 'engineer');
    $project = knowledgeProject($manager);
    $reviewerOne = knowledgeUser('Reviewer One', 'knowledge-reviewer');
    $reviewerTwo = knowledgeUser('Reviewer Two', 'knowledge-reviewer');
    $steward = knowledgeUser('Steward', 'knowledge-steward');
    $project->users()->attach([$contributor->id, $reviewerOne->id, $reviewerTwo->id, $steward->id]);
    $versionId = submitKnowledgeResource($contributor, $project);
    $resource = KnowledgeResource::firstOrFail();

    foreach ([$reviewerOne, $reviewerTwo] as $reviewer) {
        $this->actingAs($reviewer, 'sanctum')
            ->post("/api/v1/resources/{$resource->id}/versions/{$versionId}/reviews", [
                'outcome' => 'APPROVE',
            ])->assertOk();
    }

    $contribution = $resource->contributions()->firstOrFail();
    $this->actingAs($steward, 'sanctum')
        ->post("/api/v1/resources/{$resource->id}/contributions/{$contribution->id}/withdraw", [
            'reason' => 'This guidance has been superseded by a safety notice.',
        ])->assertOk();

    $this->getJson('/api/v1/resources')->assertOk()->assertJsonCount(0, 'data');
    $this->get("/api/v1/resources/{$resource->id}/versions/{$versionId}/download")
        ->assertNotFound();

    expect($contribution->fresh()->withdrawal_reason)
        ->toBe('This guidance has been superseded by a safety notice.');
    expect($resource->versions()->whereKey($versionId)->exists())->toBeTrue();
});
