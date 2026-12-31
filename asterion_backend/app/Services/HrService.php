<?php

namespace App\Services;

class HrService
{
    /**
     * Create a new class instance.
     */
    public function __construct()
    {
        //
    }

   public function getEmploymentStatus(string $staffId): string
    {
        return 'ACTIVE'; // simulated
    }
}
