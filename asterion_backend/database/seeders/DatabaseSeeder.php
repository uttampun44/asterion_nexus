<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;


class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(RoleSeeder::class);

        // User::factory(10)->create();

        // $randomUsers = [
        //     [
        //         'name' => 'John Doe',
        //         'email' => 'john.doe@example.com',
        //         'password' => bcrypt('password123'),
        //     ],
        //     [
        //         'name' => 'Jane Smith',
        //         'email' => 'jane.smith@example.com',
        //         'password' => bcrypt('password123'),
        //     ],
        //     [
        //         'name' => 'Alice Johnson',
        //         'email' => 'alice.johnson@example.com',
        //         'password' => bcrypt('password123'),
        //     ]
        // ];

    //     Role::findOrCreate('admin', 'web');

    //    User::factory()->create([
    //         'name' => 'Test',
    //         'email' => 'test@gmail.com',
    //     ]);

    //    $admin = User::factory()->create([
    //         'name' => 'admin',
    //         'email' => 'admin@gmail.com',
    //         'password' => bcrypt('admin@123'),
    //     ]);

    //     $admin->syncRoles(['admin']);

        // foreach ($randomUsers as $userData) {
        //     User::factory()->create($userData);
        // }

         User::factory()->count(50)->create();
    }
}
