<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;
use App\Models\AuditLog;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $users = User::select('id', 'name', 'email')
            ->with('roles:id,name')
            ->paginate(5);
        $roles = Role::all()->pluck('name');

        return response()->json([
            'users' => $users,
            'roles' => $roles,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {

            $data = $request->validate([
                'name'     => ['required', 'string', 'max:255'],
                'email'    => ['required', 'email', 'max:255', 'unique:users,email'],
                'password' => ['required', Password::min(6)],
                'confirm_password' => ['required', 'same:password'],
            ]);


            $user = User::create($data);

            Log::info('User created successfully', ['user' => $user]);

            return response()->json($user, 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors'  => $e->errors(),
            ], 422);

        } catch (\Throwable $e) {
            Log::error('User creation failed', ['exception' => $e]);

            return response()->json([
                'message' => 'Something went wrong',
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(User $user)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        //
    }

    /**
     * Assign a role to a user.
     */
    public function assignRole(Request $request, User $user)
    {
        $request->validate([
            'role' => ['present', 'nullable', 'string', 'exists:roles,name'],
        ]);

        $roleName = $request->input('role');
        $user->syncRoles($roleName === null ? [] : [$roleName]);

        AuditLog::record([
            'actor_id' => $request->user()->id,
            'subject_user_id' => $user->id,
            'action' => 'USER_ROLE_CHANGED',
            'details' => ['role' => $roleName],
        ]);

        Log::info('User role updated', ['user' => $user, 'role' => $roleName]);

        return response()->json([
            'message' => 'User role updated successfully',
            'role' => $roleName,
        ]);
    }
}
