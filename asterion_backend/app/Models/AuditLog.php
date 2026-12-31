<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use App\Support\AuditHash;

class AuditLog extends Model
{
    protected $fillable = [
        'project_id',
        'subject_user_id',
        'resource_id',
        'document_version_id',
        'actor_id',
        'specialist_request_id',
        'reservation_id',
        'action',
        'details',
        'previous_hash',
        'entry_hash',
    ];

    protected function casts(): array
    {
        return [
            'details' => 'array',
        ];
    }

    public static function record(array $attributes): self
    {
        $key = (string) config('app.key');
        if ($key === '') {
            throw new RuntimeException('APP_KEY must be configured to append audit events.');
        }

        return DB::transaction(function () use ($attributes, $key) {
            $head = DB::table('audit_log_chain_heads')->where('id', 1)->lockForUpdate()->first();
            if (! $head) {
                throw new RuntimeException('The audit chain head has not been initialized.');
            }

            $attributes['created_at'] = $attributes['created_at'] ?? now();
            $attributes['updated_at'] = $attributes['updated_at'] ?? $attributes['created_at'];
            $attributes['previous_hash'] = $head->last_hash;
            $attributes['entry_hash'] = null;
            $event = static::create($attributes);
            $entryHash = AuditHash::compute(
                $head->last_hash,
                $event->hashPayload(),
                $key
            );
            $event->forceFill(['entry_hash' => $entryHash])->save();
            DB::table('audit_log_chain_heads')->where('id', 1)->update([
                'last_hash' => $entryHash,
                'last_audit_id' => $event->id,
                'updated_at' => now(),
            ]);

            return $event->fresh();
        });
    }

    public function hashPayload(): array
    {
        return [
            'id' => (int) $this->id,
            'project_id' => $this->project_id === null ? null : (int) $this->project_id,
            'subject_user_id' => $this->subject_user_id === null ? null : (int) $this->subject_user_id,
            'actor_id' => (int) $this->actor_id,
            'resource_id' => $this->resource_id === null ? null : (int) $this->resource_id,
            'document_version_id' => $this->document_version_id === null ? null : (int) $this->document_version_id,
            'specialist_request_id' => $this->specialist_request_id === null ? null : (int) $this->specialist_request_id,
            'reservation_id' => $this->reservation_id === null ? null : (int) $this->reservation_id,
            'action' => $this->action,
            'details' => $this->details,
            'created_at' => $this->created_at?->format($this->getDateFormat()),
        ];
    }
}
