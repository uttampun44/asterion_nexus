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
use App\Http\Controllers\Api\KnowledgeResourceController;
use App\Http\Controllers\Api\ProjectMembershipController;
use App\Http\Controllers\Api\PermissionController;
use App\Http\Controllers\Api\InspectionController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('v1')->name('api.v1.')->group(function () {
   Route::post('user', [UserController::class, 'store']);
   Route::post('login', [AuthController::class, 'login'])->name('login');
   Route::middleware('auth:sanctum')->group(function () { 
      Route::get('dashboard', function () {
           return response()->json(['message' => 'Welcome to the dashboard!']);
           })->name('dashboard');
      Route::post('logout', [AuthController::class, 'logout'])->name('logout');
      Route::post('users/{user}/roles', [UserController::class, 'assignRole'])
         ->middleware('permission:users.manage')
         ->name('users.roles.assign');
   
      // fetch all users
      Route::get('users', [UserController::class, 'index'])->middleware('permission:users.manage')->name('users');
      Route::put('user/{user}', [UserController::class, 'update'])->middleware('role:admin');
      Route::get('permissions', [PermissionController::class, 'index'])->middleware('role:admin');
      Route::put('permissions', [PermissionController::class, 'update'])->middleware('role:admin');
      Route::get('projects', [ProjectController::class, 'index'])->name('projects.index');
      Route::get('projects/{project}/members', [ProjectMembershipController::class, 'index'])->name('projects.members.index');
      Route::post('projects/{project}/members', [ProjectMembershipController::class, 'store'])->name('projects.members.store');
      Route::delete('projects/{project}/members/{user}', [ProjectMembershipController::class, 'destroy'])->name('projects.members.destroy');
      Route::get('resources', [KnowledgeResourceController::class, 'index'])->name('resources.index');
      Route::post('resources', [KnowledgeResourceController::class, 'store'])->name('resources.store');
      Route::post('resources/{resource}/revisions', [KnowledgeResourceController::class, 'storeRevision'])->name('resources.revisions.store');
      Route::post('resources/{resource}/versions/{version}/reviews', [KnowledgeResourceController::class, 'review'])->name('resources.reviews.store');
      Route::post('resources/{resource}/versions/{version}/resolve', [KnowledgeResourceController::class, 'resolveConflict'])->name('resources.reviews.resolve');
      Route::post('resources/{resource}/contributions/{contribution}/withdraw', [KnowledgeResourceController::class, 'withdrawContribution'])->name('resources.contributions.withdraw');
      Route::get('resources/{resource}/versions/{version}/download', [KnowledgeResourceController::class, 'download'])->name('resources.versions.download');
      Route::get('inspections', [InspectionController::class, 'index'])->name('inspections.index');
      Route::post('projects/{project}/inspections', [InspectionController::class, 'store'])->name('projects.inspections.store');
      Route::get('inspections/{inspection}', [InspectionController::class, 'show'])->name('inspections.show');
      Route::patch('inspections/{inspection}', [InspectionController::class, 'update'])->name('inspections.update');
      Route::post('inspections/{inspection}/evidence', [InspectionController::class, 'uploadEvidence'])->name('inspections.evidence.store');
      Route::post('inspections/{inspection}/sign', [InspectionController::class, 'sign'])->name('inspections.sign');
      Route::post('inspections/{inspection}/corrections', [InspectionController::class, 'createCorrection'])->name('inspections.corrections.store');
      Route::post('inspections/{inspection}/conflicts/{conflict}/resolve', [InspectionController::class, 'resolveConflict'])->name('inspections.conflicts.resolve');
      Route::get('inspections/{inspection}/evidence/{evidence}/download', [InspectionController::class, 'downloadEvidence'])->name('inspections.evidence.download');
      Route::get('inspections/{inspection}/signature', [InspectionController::class, 'downloadSignature'])->name('inspections.signature.download');
      
      Route::get('specialists', [SpecialistController::class, 'index'])->name('specialists.index');
      Route::get('certifications', [CertificationController::class, 'index'])->name('certifications.index');
      Route::get('audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
      Route::get('audit-logs/verify', [AuditLogController::class, 'verify'])->middleware('role:admin')->name('audit-logs.verify');
      Route::get('audit-logs/export', [AuditLogController::class, 'export'])->name('audit-logs.export');
      Route::post('specialist-requests', [SpecialistRequestController::class, 'store'])->name('specialist-request.store');
      Route::get('reservations', [ReservationController::class, 'index'])->name('reservations.index');
      Route::get('reservations/review', [ReservationController::class, 'reviewQueue'])->name('reservations.review');
      Route::post('specialist-requests/{specialistRequest}/reserve', [ReservationController::class, 'reserve'])->name('reservations.reserve');
      Route::post('reservations/{reservation}/cancel', [ReservationController::class, 'cancel'])->name('reservations.cancel');
      });
});