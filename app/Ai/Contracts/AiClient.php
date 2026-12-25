<?php

namespace App\Ai\Contracts;

use App\Ai\Data\AiResponse;
use App\Ai\Exceptions\AiRequestException;

interface AiClient
{
    /**
     * Send a chat completion request to the AI server.
     *
     * @param  list<array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     *
     * @throws AiRequestException
     */
    public function chat(array $messages, array $options = []): AiResponse;

    /**
     * Send a single-turn prompt to the AI server.
     *
     * @param  array<string, mixed>  $options
     *
     * @throws AiRequestException
     */
    public function ask(string $prompt, ?string $systemPrompt = null, array $options = []): AiResponse;

    /**
     * Retrieve the list of models exposed by the AI server.
     *
     * @return list<array<string, mixed>>
     *
     * @throws AiRequestException
     */
    public function models(): array;

    /**
     * Determine whether the AI server is reachable and healthy.
     */
    public function isHealthy(): bool;
}
