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

        $northQuay = Project::firstOrCreate(
            ['code' => 'NQ-204'],
            [
                'name'        => 'North Quay Retrofit',
                'client_name' => 'Demo Client',
                'project_manager_id'  => $manager->id,
            ]
        );

        $eastRiver = Project::firstOrCreate(
            ['code' => 'ER-305'],
            [
                'name'               => 'East River Bridge',
                'client_name'        => 'Demo Client B',
                'project_manager_id' => $manager->id,
            ]
        );

        foreach ([$northQuay, $eastRiver] as $project) {
            $memberIds = User::role([
                'engineer',
                'knowledge-steward',
                'knowledge-reviewer',
                'project-manager',
            ])->pluck('id')->all();

            $project->users()->syncWithoutDetaching(array_fill_keys($memberIds, ['added_by' => $manager->id]));
        }
    }
}
