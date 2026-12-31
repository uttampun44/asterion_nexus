<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\PermissionCatalog;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class PermissionController extends Controller
{
    public function index()
    {
        $catalog = PermissionCatalog::defaults();
        $permissions = Permission::query()
            ->whereIn('name', array_keys($catalog))
            ->get()
            ->keyBy('name');
        $roles = Role::query()
            ->whereIn('name', PermissionCatalog::roles())
            ->with('permissions:id,name')
            ->orderBy('name')
            ->get();
        $matrix = [];

        foreach (array_keys($catalog) as $permission) {
            foreach ($roles as $role) {
                $matrix[$permission][$role->name] = $permissions->has($permission)
                    && $role->permissions->contains('name', $permission);
            }
        }

        return response()->json([
            'roles' => $roles->pluck('name')->values(),
            'permissions' => array_keys($catalog),
            'matrix' => $matrix,
        ]);
    }

    public function update(Request $request)
    {
        $matrix = $request->input('matrix');
        if (! is_array($matrix)) {
            throw ValidationException::withMessages(['matrix' => 'A permission matrix is required.']);
        }

        $catalog = PermissionCatalog::defaults();
        $roles = Role::query()->whereIn('name', PermissionCatalog::roles())->get()->keyBy('name');
        foreach ($catalog as $permission => $defaultRoles) {
            $values = $matrix[$permission] ?? null;
            if (! is_array($values)) {
                throw ValidationException::withMessages(["matrix.{$permission}" => 'Permission role values are required.']);
            }
            foreach ($roles as $role) {
                if (! array_key_exists($role->name, $values) || ! is_bool($values[$role->name])) {
                    throw ValidationException::withMessages(["matrix.{$permission}.{$role->name}" => 'A boolean value is required.']);
                }
                if ($permission === 'users.manage' && $role->name === 'admin' && ! $values[$role->name]) {
                    throw ValidationException::withMessages(['matrix.users.manage.admin' => 'At least one administrator role must retain user management.']);
                }
            }
        }

        foreach ($roles as $role) {
            $permissions = [];
            foreach ($catalog as $permission => $defaultRoles) {
                if ($matrix[$permission][$role->name]) {
                    $permissions[] = Permission::findOrCreate($permission, 'web');
                } else {
                    Permission::findOrCreate($permission, 'web');
                }
            }
            $role->syncPermissions($permissions);
        }

        return response()->json(['message' => 'Role permissions saved.']);
    }
}
