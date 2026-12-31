<?php

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Database\Seeders\PermissionSeeder;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(PermissionSeeder::class);
});

function membershipUser(string $role): User
{
    $user = User::factory()->create();
    $user->assignRole(Role::firstOrCreate(['name' => $role, 'guard_name' => 'web']));

    return $user;
}

test('project managers can assign members and project members see only assigned projects', function () {
    $manager = membershipUser('project-manager');
    $member = membershipUser('engineer');
    $otherManager = membershipUser('project-manager');
    $project = Project::create([
        'code' => 'MEM-001',
        'name' => 'Member project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    $otherProject = Project::create([
        'code' => 'MEM-002',
        'name' => 'Other project',
        'client_name' => 'Other client',
        'project_manager_id' => $otherManager->id,
    ]);

    $this->actingAs($manager, 'sanctum')
        ->postJson("/api/v1/projects/{$project->id}/members", ['user_id' => $member->id])
        ->assertCreated();

    $this->actingAs($member, 'sanctum')
        ->getJson('/api/v1/projects')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $project->id);

    $this->actingAs($member, 'sanctum')
        ->getJson("/api/v1/projects/{$otherProject->id}/members")
        ->assertForbidden();
});

test('the users directory is restricted to administrators', function () {
    $engineer = membershipUser('engineer');

    $this->actingAs($engineer, 'sanctum')
        ->getJson('/api/v1/users')
        ->assertForbidden();
});

test('permission changes persist and are enforced by knowledge endpoints', function () {
    $admin = membershipUser('admin');
    $manager = membershipUser('project-manager');
    $engineer = membershipUser('engineer');
    $project = Project::create([
        'code' => 'PERM-001',
        'name' => 'Permission project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    $project->users()->attach($engineer->id, ['added_by' => $manager->id]);

    $matrix = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/permissions')
        ->assertOk()
        ->json('matrix');
    $matrix['documents.upload']['engineer'] = false;

    $this->putJson('/api/v1/permissions', ['matrix' => $matrix])
        ->assertOk();

    $this->actingAs($engineer, 'sanctum')
        ->post('/api/v1/resources', [
            'project_id' => $project->id,
            'title' => 'Should be denied',
            'file' => UploadedFile::fake()->createWithContent('guide.pdf', "%PDF-1.4\nGuide"),
        ])
        ->assertForbidden();
});
