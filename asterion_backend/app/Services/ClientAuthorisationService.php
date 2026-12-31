<?php

namespace App\Services;

class ClientAuthorisationService
{
    public function isAuthorised(string $staffId): string
    {
        return 'APPROVED';
    }
}
