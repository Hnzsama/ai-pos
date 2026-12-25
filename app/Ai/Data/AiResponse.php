<?php

namespace App\Ai\Data;

final readonly class AiResponse
{
    /**
     * @param  array<string, mixed>  $raw
     */
    public function __construct(
        public string $content,
        public string $model,
        public ?string $finishReason,
        public int $promptTokens,
        public int $completionTokens,
        public int $totalTokens,
        public array $raw,
        public ?string $reasoningContent = null,
    ) {}
}
