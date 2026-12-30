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
        foreach ([
        ['AG-001', 'Alex Morgan', 'Vibration analysis', '2027-12-31'],
        ['AG-002', 'Nina Patel',  'Corrosion survey',   '2027-12-31'],
        ['AG-003', 'Tom Evans',   'Load testing',       '2026-12-31'],
    ] as [$staffId, $name, $expertise, $expiry]) {
        $specialist = Specialist::updateOrCreate(
            ['staff_id' => $staffId],
            ['name' => $name, 'expertise' => $expertise]
        );

        $specialist->certifications()->updateOrCreate(
            [],
            ['name' => $expertise, 'valid_from' => '2026-01-01', 'valid_to' => $expiry]
        );
    }
    }
}
