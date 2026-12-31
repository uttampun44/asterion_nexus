<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $roles = [
            'admin',
            'knowledge-steward',
            'project-manager',
            'engineer',
            'knowledge-reviewer',
        ];

        foreach ($roles as $role){
            Role::findOrCreate($role, 'web');
        }

        $this->call(PermissionSeeder::class);
    }
}
