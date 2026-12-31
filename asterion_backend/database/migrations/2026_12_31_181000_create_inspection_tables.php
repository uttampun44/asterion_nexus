<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inspections', function (Blueprint $table) {
            $table->id();
            $table->uuid('client_uuid')->unique();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->string('title');
            $table->date('inspection_date');
            $table->string('site_location')->nullable();
            $table->text('notes')->nullable();
            $table->json('findings');
            $table->string('status', 20)->default('DRAFT');
            $table->unsignedInteger('revision')->default(1);
            $table->string('client_name')->nullable();
            $table->string('client_organisation')->nullable();
            $table->string('signature_path')->nullable();
            $table->string('signature_sha256', 64)->nullable();
            $table->foreignId('signed_by')->nullable()->constrained('users');
            $table->timestamp('signed_at')->nullable();
            $table->string('signed_record_hash', 64)->nullable();
            $table->timestamps();
            $table->index(['project_id', 'status', 'inspection_date']);
        });

        Schema::create('inspection_evidence', function (Blueprint $table) {
            $table->id();
            $table->uuid('client_uuid')->unique();
            $table->foreignId('inspection_id')->constrained()->cascadeOnDelete();
            $table->foreignId('uploaded_by')->constrained('users');
            $table->string('original_file_name');
            $table->string('storage_path');
            $table->string('mime_type', 150);
            $table->unsignedBigInteger('file_size');
            $table->string('sha256', 64);
            $table->timestamps();
        });

        Schema::create('inspection_sync_conflicts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inspection_id')->constrained()->cascadeOnDelete();
            $table->uuid('client_revision_uuid');
            $table->unsignedInteger('base_revision')->nullable();
            $table->json('submitted_payload');
            $table->json('server_snapshot');
            $table->string('signature_path')->nullable();
            $table->string('signature_sha256', 64)->nullable();
            $table->string('status', 20)->default('OPEN');
            $table->foreignId('resolved_by')->nullable()->constrained('users');
            $table->string('resolution', 30)->nullable();
            $table->timestamps();
            $table->unique(['inspection_id', 'client_revision_uuid'], 'inspection_conflict_revision_unique');
        });

        Schema::create('inspection_corrections', function (Blueprint $table) {
            $table->id();
            $table->uuid('client_uuid')->unique();
            $table->foreignId('inspection_id')->constrained()->cascadeOnDelete();
            $table->foreignId('source_conflict_id')->nullable()->unique()->constrained('inspection_sync_conflicts')->nullOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->text('notes');
            $table->json('findings');
            $table->string('signature_path')->nullable();
            $table->string('signature_sha256', 64)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inspection_corrections');
        Schema::dropIfExists('inspection_sync_conflicts');
        Schema::dropIfExists('inspection_evidence');
        Schema::dropIfExists('inspections');
    }
};
