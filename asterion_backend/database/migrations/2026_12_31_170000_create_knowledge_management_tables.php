<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('resources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedBigInteger('current_version_id')->nullable();
            $table->timestamps();
            $table->index(['project_id', 'title']);
        });

        Schema::create('document_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('resource_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('version_number');
            $table->string('variant_region')->nullable();
            $table->foreignId('variant_of_version_id')->nullable()->constrained('document_versions')->nullOnDelete();
            $table->string('original_file_name');
            $table->string('storage_path');
            $table->string('mime_type', 150);
            $table->unsignedBigInteger('file_size');
            $table->text('summary')->nullable();
            $table->foreignId('submitted_by')->constrained('users');
            $table->string('status', 20)->default('PENDING');
            $table->foreignId('resolved_by')->nullable()->constrained('users');
            $table->text('resolution_rationale')->nullable();
            $table->timestamps();
            $table->unique(['resource_id', 'version_number']);
            $table->index(['resource_id', 'status']);
        });

        Schema::create('contributions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('resource_id')->constrained()->cascadeOnDelete();
            $table->foreignId('document_version_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('contributor_id')->constrained('users');
            $table->string('source_organisation')->nullable();
            $table->timestamp('effective_from')->nullable();
            $table->timestamp('withdrawn_at')->nullable();
            $table->text('withdrawal_reason')->nullable();
            $table->timestamps();
            $table->index(['resource_id', 'effective_from']);
        });

        Schema::create('review_decisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_version_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reviewer_id')->constrained('users');
            $table->string('outcome', 10);
            $table->text('comment')->nullable();
            $table->boolean('is_steward_resolution')->default(false);
            $table->timestamps();
            $table->unique(
                ['document_version_id', 'reviewer_id', 'is_steward_resolution'],
                'review_decisions_version_reviewer_resolution_unique'
            );
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->foreignId('resource_id')->nullable()->after('project_id')->constrained()->nullOnDelete();
            $table->foreignId('document_version_id')->nullable()->after('resource_id')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('document_version_id');
            $table->dropConstrainedForeignId('resource_id');
        });

        Schema::dropIfExists('review_decisions');
        Schema::dropIfExists('contributions');
        Schema::dropIfExists('document_versions');
        Schema::dropIfExists('resources');
    }
};
