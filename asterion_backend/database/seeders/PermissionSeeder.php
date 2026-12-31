<?php

namespace Database\Seeders;

use App\Support\PermissionCatalog;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        foreach (PermissionCatalog::roles() as $roleName) {
            $role = Role::findOrCreate($roleName, 'web');
            $alreadyConfigured = $role->permissions()->exists();

            foreach (PermissionCatalog::defaults() as $permissionName => $defaultRoles) {
                $permission = Permission::findOrCreate($permissionName, 'web');
                if (! $alreadyConfigured && in_array($roleName, $defaultRoles, true)) {
                    $role->givePermissionTo($permission);
                }
            }
        }
    }
}
