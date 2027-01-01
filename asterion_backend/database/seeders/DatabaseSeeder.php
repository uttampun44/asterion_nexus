<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RoleSeeder::class);

        $password = env('DEMO_PASSWORD', 'password123');

        $users = [
            'admin@asterion.local' => ['name' => 'Asterion Admin', 'role' => 'admin'],
            'manager@asterion.local' => ['name' => 'Demo Project Manager', 'role' => 'project-manager'],
            'engineer@asterion.local' => ['name' => 'Demo Engineer', 'role' => 'engineer'],
            'steward@asterion.local' => ['name' => 'Demo Knowledge Steward', 'role' => 'knowledge-steward'],
            'reviewer@asterion.local' => ['name' => 'Demo Knowledge Reviewer', 'role' => 'knowledge-reviewer'],
        ];

        $adminEmail = env('ADMIN_EMAIL');
        $adminPassword = env('ADMIN_PASSWORD');

        if ($adminEmail) {
            $users[$adminEmail] = [
                'name' => 'Asterion Admin',
                'role' => 'admin',
                'password' => $adminPassword ?: $password,
            ];
            unset($users['admin@asterion.local']);
        }

        foreach ($users as $email => $details) {
            $user = User::updateOrCreate(
                ['email' => $email],
                [
                    'name' => $details['name'],
                    'password' => $details['password'] ?? $password,
                    'email_verified_at' => now(),
                ],
            );
            $user->syncRoles([$details['role']]);
        }

        $this->call([
            ProjectSeeder::class,
            SpecialistSeeder::class,
            CertificationSeeder::class,
        ]);
    }
}
