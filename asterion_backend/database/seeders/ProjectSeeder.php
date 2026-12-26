<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Project;
use App\Models\User;

class ProjectSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $manager = User::role('project-manager')->firstOrFail();
        Project::firstOrCreate(
            ['code' => 'NQ-204'],
            [
                'name'        => 'North Quay Retrofit',
                'client_name' => 'Demo Client',
                'project_manager_id'  => $manager->id, 
            ]
        );
    }
}
