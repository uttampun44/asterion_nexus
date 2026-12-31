<?php

use App\Support\AuditHash;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $key = (string) config('app.key');
        if ($key === '') {
            throw new RuntimeException('APP_KEY must be configured before migrating the audit chain.');
        }

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->unsignedBigInteger('project_id')->nullable()->change();
            $table->foreignId('subject_user_id')->nullable()->after('actor_id')->constrained('users')->nullOnDelete();
            $table->string('previous_hash', 64)->nullable();
            $table->string('entry_hash', 64)->nullable()->unique();
        });

        Schema::create('audit_log_chain_heads', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->string('last_hash', 64)->nullable();
            $table->unsignedBigInteger('last_audit_id')->nullable();
            $table->timestamps();
        });

        $previousHash = null;
        foreach (DB::table('audit_logs')->orderBy('id')->get() as $row) {
            $details = $row->details === null ? null : json_decode($row->details, true, flags: JSON_THROW_ON_ERROR);
            $payload = [
                'id' => (int) $row->id,
                'project_id' => $row->project_id === null ? null : (int) $row->project_id,
                'subject_user_id' => $row->subject_user_id === null ? null : (int) $row->subject_user_id,
                'actor_id' => (int) $row->actor_id,
                'resource_id' => $row->resource_id === null ? null : (int) $row->resource_id,
                'document_version_id' => $row->document_version_id === null ? null : (int) $row->document_version_id,
                'specialist_request_id' => $row->specialist_request_id === null ? null : (int) $row->specialist_request_id,
                'reservation_id' => $row->reservation_id === null ? null : (int) $row->reservation_id,
                'action' => $row->action,
                'details' => $details,
                'created_at' => $row->created_at,
            ];
            $entryHash = AuditHash::compute($previousHash, $payload, $key);
            DB::table('audit_logs')->where('id', $row->id)->update([
                'previous_hash' => $previousHash,
                'entry_hash' => $entryHash,
            ]);
            $previousHash = $entryHash;
        }

        DB::table('audit_log_chain_heads')->insert([
            'id' => 1,
            'last_hash' => $previousHash,
            'last_audit_id' => DB::table('audit_logs')->max('id'),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        if (DB::table('audit_logs')->whereNull('project_id')->exists()) {
            throw new RuntimeException('Global audit events exist; export or remove them before rolling back this migration.');
        }

        Schema::dropIfExists('audit_log_chain_heads');
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropUnique(['entry_hash']);
            $table->dropConstrainedForeignId('subject_user_id');
            $table->dropColumn(['previous_hash', 'entry_hash']);
            $table->unsignedBigInteger('project_id')->nullable(false)->change();
        });
    }
};
