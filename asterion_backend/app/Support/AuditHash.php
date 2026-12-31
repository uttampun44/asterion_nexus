<?php

namespace App\Support;

class AuditHash
{
    public static function compute(?string $previousHash, array $payload, string $key): string
    {
        return hash_hmac(
            'sha256',
            ($previousHash ?? '') . "\n" . json_encode(
                self::normalize($payload),
                JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
            ),
            $key
        );
    }

    private static function normalize(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        if (! array_is_list($value)) {
            ksort($value);
        }

        foreach ($value as $key => $nested) {
            $value[$key] = self::normalize($nested);
        }

        return $value;
    }
}
