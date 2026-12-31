<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\SpecialistRequestController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\SpecialistController;
use App\Http\Controllers\Api\CertificationController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->name('api.v1.')->group(function () {
   Route::apiResource('user', UserController::class)->only(['store', 'update']);
   Route::post('login', [AuthController::class, 'login'])->name('login');
   Route::middleware('auth:sanctum')->group(function () { 
      Route::get('dashboard', function () {
           return response()->json(['message' => 'Welcome to the dashboard!']);
           })->name('dashboard');
      Route::post('logout', [AuthController::class, 'logout'])->name('logout');
      Route::post('users/{user}/roles', [UserController::class, 'assignRole'])
         ->middleware('role:admin')
         ->name('users.roles.assign');
   
      // fetch all users
      Route::get('users', [UserController::class, 'index'])->name('users');
      Route::get('projects', [ProjectController::class, 'index'])->name('projects.index');
      
      Route::get('specialists', [SpecialistController::class, 'index'])->name('specialists.index');
      Route::get('certifications', [CertificationController::class, 'index'])->name('certifications.index');
      Route::post('specialist-requests', [SpecialistRequestController::class, 'store'])->name('specialist-request.store');
      });
});