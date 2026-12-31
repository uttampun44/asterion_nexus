<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\SpecialistRequestController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\SpecialistController;
use App\Http\Controllers\Api\CertificationController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\AuditLogController;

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
      Route::get('audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
      Route::post('specialist-requests', [SpecialistRequestController::class, 'store'])->name('specialist-request.store');
      Route::get('reservations', [ReservationController::class, 'index'])->name('reservations.index');
      Route::get('reservations/review', [ReservationController::class, 'reviewQueue'])->name('reservations.review');
      Route::post('specialist-requests/{specialistRequest}/reserve', [ReservationController::class, 'reserve'])->name('reservations.reserve');
      Route::post('reservations/{reservation}/cancel', [ReservationController::class, 'cancel'])->name('reservations.cancel');
      });
});