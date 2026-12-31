<?php

namespace App\Support;

class PermissionCatalog
{
    public static function roles(): array
    {
        return [
            'admin',
            'knowledge-steward',
            'engineer',
            'knowledge-reviewer',
            'project-manager',
        ];
    }

    public static function defaults(): array
    {
        return [
            'users.manage' => ['admin'],
            'documents.view' => ['knowledge-steward', 'engineer', 'knowledge-reviewer', 'project-manager'],
            'documents.upload' => ['knowledge-steward', 'engineer'],
            'documents.review' => ['knowledge-reviewer'],
            'documents.publish' => ['knowledge-reviewer'],
            'documents.resolve' => ['knowledge-steward'],
            'documents.withdraw' => ['knowledge-steward'],
            'audit.view' => ['admin', 'knowledge-steward', 'project-manager'],
        ];
    }
}
