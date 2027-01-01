<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Specialist;

class CertificationSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        //
        foreach (Specialist::all() as $specialist) {
            $specialist->certifications()->firstOrCreate(
                ['name' => 'Vibration Analysis'],
                [
                    'valid_from' => '2027-01-01',
                    'valid_to'   => $specialist->staff_id === 'AG-003'
                        ? '2027-12-31'   // Tom expires soon
                        : '2027-12-31',
                ]
            );
        }
    }
}
