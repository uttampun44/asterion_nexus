<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Specialist;

class SpecialistSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        //
        foreach (
            [
                ['AG-001', 'Alex Morgan'],
                ['AG-002', 'Nina Patel'],
                ['AG-003', 'Tom Evans'],
            ] as [$staffId, $name]
        ) {
            Specialist::firstOrCreate(
                ['staff_id' => $staffId],
                ['name' => $name, 'expertise' => 'Vibration analysis']
            );
        }
    }
}
