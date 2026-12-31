<?php

use App\Models\AuditLog;
use App\Models\Project;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(PermissionSeeder::class);
});

function auditChainUser(string $role): User
{
    $user = User::factory()->create();
    $user->assignRole(Role::findOrCreate($role, 'web'));

    return $user;
}

test('audit chain verification detects tampered event data', function () {
    $admin = auditChainUser('admin');
    AuditLog::record([
        'actor_id' => $admin->id,
        'action' => 'TEST_EVENT',
        'details' => ['value' => 'original'],
    ]);

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/audit-logs/verify')
        ->assertOk()
        ->assertJsonPath('valid', true)
        ->assertJsonPath('entries_checked', 1);

    DB::table('audit_logs')->where('action', 'TEST_EVENT')->update([
        'details' => json_encode(['value' => 'changed']),
    ]);

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/audit-logs/verify')
        ->assertOk()
        ->assertJsonPath('valid', false)
        ->assertJsonPath('reason', 'entry_hash_mismatch');
});

test('audit events are visible only to authorized project members', function () {
    $manager = auditChainUser('project-manager');
    $steward = auditChainUser('knowledge-steward');
    $outsider = auditChainUser('knowledge-steward');
    $project = Project::create([
        'code' => 'AUD-001',
        'name' => 'Audit project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    $project->users()->attach($steward->id, ['added_by' => $manager->id]);
    AuditLog::record([
        'project_id' => $project->id,
        'actor_id' => $manager->id,
        'action' => 'PROJECT_EVENT',
        'details' => ['value' => 'scoped'],
    ]);

    $this->actingAs($steward, 'sanctum')
        ->getJson('/api/v1/audit-logs')
        ->assertOk()
        ->assertJsonCount(1);

    $this->actingAs($outsider, 'sanctum')
        ->getJson('/api/v1/audit-logs')
        ->assertOk()
        ->assertJsonCount(0);
});

test('audit log can be filtered by project', function () {
    $admin = auditChainUser('admin');
    $manager = auditChainUser('project-manager');
    $firstProject = Project::create([
        'code' => 'AUD-002',
        'name' => 'First audit project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    $secondProject = Project::create([
        'code' => 'AUD-003',
        'name' => 'Second audit project',
        'client_name' => 'Client',
        'project_manager_id' => $manager->id,
    ]);
    foreach ([$firstProject, $secondProject] as $project) {
        AuditLog::record([
            'project_id' => $project->id,
            'actor_id' => $manager->id,
            'action' => $project->code,
            'details' => [],
        ]);
    }

    $this->actingAs($admin, 'sanctum')
        ->getJson("/api/v1/audit-logs?project_id={$firstProject->id}")
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.action', 'AUD-002');
});
