<?php

namespace App\Ai;

use App\Ai\Contracts\AiClient;
use App\Ai\Data\AiResponse;
use App\Ai\Exceptions\AiRequestException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;

class LlamafileClient implements AiClient
{
    public function __construct(
        private string $baseUrl,
        private string $model,
        private ?string $apiKey = null,
        private int $connectTimeout = 5,
        private int $timeout = 120,
        private float $temperature = 0.7,
        private int $maxTokens = 2048,
    ) {}

    /**
     * @param  list<array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     */
    public function chat(array $messages, array $options = []): AiResponse
    {
        $payload = array_merge([
            'model' => $this->model,
            'messages' => $messages,
            'temperature' => $this->temperature,
            'max_tokens' => $this->maxTokens,
        ], $options);

        try {
            $data = $this->http()
                ->post('/v1/chat/completions', $payload)
                ->throw()
                ->json();
        } catch (ConnectionException|RequestException $exception) {
            throw new AiRequestException(
                'Failed to communicate with the llamafile AI server: '.$exception->getMessage(),
                (int) $exception->getCode(),
                $exception,
            );
        }

        if (! is_array($data)) {
            throw new AiRequestException('Unexpected non-JSON response from the llamafile AI server.');
        }

        $choices = $data['choices'] ?? null;

        if (! is_array($choices) || ! isset($choices[0]) || ! is_array($choices[0])) {
            throw new AiRequestException('The llamafile AI server response did not contain any choices.');
        }

        $firstChoice = $choices[0];
        $message = is_array($firstChoice['message'] ?? null) ? $firstChoice['message'] : [];
        $content = $message['content'] ?? null;

        if (! is_string($content)) {
            throw new AiRequestException('The llamafile AI server response did not contain message content.');
        }

        $reasoningContent = is_string($message['reasoning_content'] ?? null)
            ? $message['reasoning_content']
            : null;

        $usage = is_array($data['usage'] ?? null) ? $data['usage'] : [];
        $model = is_string($data['model'] ?? null) ? $data['model'] : $this->model;
        $finishReason = is_string($firstChoice['finish_reason'] ?? null) ? $firstChoice['finish_reason'] : null;

        /** @var array<string, mixed> $raw */
        $raw = $data;

        return new AiResponse(
            content: $content,
            model: $model,
            finishReason: $finishReason,
            promptTokens: is_numeric($usage['prompt_tokens'] ?? null) ? (int) $usage['prompt_tokens'] : 0,
            completionTokens: is_numeric($usage['completion_tokens'] ?? null) ? (int) $usage['completion_tokens'] : 0,
            totalTokens: is_numeric($usage['total_tokens'] ?? null) ? (int) $usage['total_tokens'] : 0,
            raw: $raw,
            reasoningContent: $reasoningContent,
        );
    }

    /**
     * @param  array<string, mixed>  $options
     */
    public function ask(string $prompt, ?string $systemPrompt = null, array $options = []): AiResponse
    {
        $messages = [];

        if ($systemPrompt !== null && $systemPrompt !== '') {
            $messages[] = [
                'role' => 'system',
                'content' => $systemPrompt,
            ];
        }

        $messages[] = [
            'role' => 'user',
            'content' => $prompt,
        ];

        return $this->chat($messages, $options);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function models(): array
    {
        try {
            $data = $this->http()
                ->get('/v1/models')
                ->throw()
                ->json();
        } catch (ConnectionException|RequestException $exception) {
            throw new AiRequestException(
                'Failed to fetch models from the llamafile AI server: '.$exception->getMessage(),
                (int) $exception->getCode(),
                $exception,
            );
        }

        if (! is_array($data) || ! is_array($data['data'] ?? null)) {
            throw new AiRequestException('Unexpected models payload from the llamafile AI server.');
        }

        $models = [];

        foreach ($data['data'] as $item) {
            if (is_array($item)) {
                /** @var array<string, mixed> $item */
                $models[] = $item;
            }
        }

        return $models;
    }

    public function isHealthy(): bool
    {
        try {
            $response = $this->http()->get('/health');

            if (! $response->successful()) {
                return false;
            }

            return $response->json('status') === 'ok';
        } catch (ConnectionException) {
            return false;
        }
    }

    private function http(): PendingRequest
    {
        $request = Http::baseUrl(rtrim($this->baseUrl, '/'))
            ->acceptJson()
            ->asJson()
            ->connectTimeout($this->connectTimeout)
            ->timeout($this->timeout);

        if ($this->apiKey !== null && $this->apiKey !== '') {
            $request = $request->withToken($this->apiKey);
        }

        return $request;
    }
}
