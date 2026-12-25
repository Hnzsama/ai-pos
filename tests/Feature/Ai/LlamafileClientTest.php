<?php

use App\Ai\Contracts\AiClient;
use App\Ai\Exceptions\AiRequestException;
use App\Ai\LlamafileClient;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

test('the container resolves AiClient to LlamafileClient', function () {
    expect(app(AiClient::class))->toBeInstanceOf(LlamafileClient::class);
});

test('chat sends an OpenAI-compatible chat completion request and parses the response', function () {
    Http::preventStrayRequests();

    Http::fake([
        'http://127.0.0.1:8080/v1/chat/completions' => Http::response([
            'id' => 'chatcmpl-123',
            'model' => 'DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf',
            'choices' => [
                [
                    'index' => 0,
                    'message' => [
                        'role' => 'assistant',
                        'content' => 'Halo! Ada yang bisa saya bantu?',
                        'reasoning_content' => 'User said hello.',
                    ],
                    'finish_reason' => 'stop',
                ],
            ],
            'usage' => [
                'prompt_tokens' => 12,
                'completion_tokens' => 8,
                'total_tokens' => 20,
            ],
        ]),
    ]);

    $client = new LlamafileClient(
        baseUrl: 'http://127.0.0.1:8080',
        model: 'DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf',
        apiKey: 'secret-token',
    );

    $response = $client->chat(
        messages: [
            ['role' => 'user', 'content' => 'Halo'],
        ],
        options: [
            'temperature' => 0.2,
        ],
    );

    expect($response->content)->toBe('Halo! Ada yang bisa saya bantu?')
        ->and($response->reasoningContent)->toBe('User said hello.')
        ->and($response->model)->toBe('DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf')
        ->and($response->finishReason)->toBe('stop')
        ->and($response->promptTokens)->toBe(12)
        ->and($response->completionTokens)->toBe(8)
        ->and($response->totalTokens)->toBe(20);

    Http::assertSent(function (Request $request): bool {
        return $request->url() === 'http://127.0.0.1:8080/v1/chat/completions'
            && $request->hasHeader('Authorization', 'Bearer secret-token')
            && $request['model'] === 'DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf'
            && $request['temperature'] === 0.2
            && $request['messages'] === [
                ['role' => 'user', 'content' => 'Halo'],
            ];
    });
});

test('ask builds system and user messages before calling chat completions', function () {
    Http::preventStrayRequests();

    Http::fake([
        'http://127.0.0.1:8080/v1/chat/completions' => Http::response([
            'model' => 'test-model',
            'choices' => [
                [
                    'message' => [
                        'role' => 'assistant',
                        'content' => 'Siap.',
                    ],
                    'finish_reason' => 'stop',
                ],
            ],
        ]),
    ]);

    $client = new LlamafileClient(
        baseUrl: 'http://127.0.0.1:8080',
        model: 'test-model',
    );

    $response = $client->ask('Tes koneksi', 'Kamu adalah asisten POS.');

    expect($response->content)->toBe('Siap.');

    Http::assertSent(function (Request $request): bool {
        return ! $request->hasHeader('Authorization')
            && $request['messages'] === [
                ['role' => 'system', 'content' => 'Kamu adalah asisten POS.'],
                ['role' => 'user', 'content' => 'Tes koneksi'],
            ];
    });
});

test('chat throws AiRequestException on HTTP error, connection failure, or malformed payload', function (string $scenario) {
    Http::preventStrayRequests();

    $fakeResponse = match ($scenario) {
        'server_error' => Http::response(['error' => 'Internal error'], 500),
        'connection_failure' => Http::failedConnection(),
        'missing_choices' => Http::response(['model' => 'test-model']),
        'missing_content' => Http::response(['choices' => [['message' => ['role' => 'assistant']]]]),
    };

    Http::fake([
        'http://127.0.0.1:8080/v1/chat/completions' => $fakeResponse,
    ]);

    $client = new LlamafileClient(
        baseUrl: 'http://127.0.0.1:8080',
        model: 'test-model',
    );

    expect(fn () => $client->ask('Halo'))
        ->toThrow(AiRequestException::class);
})->with([
    'server_error',
    'connection_failure',
    'missing_choices',
    'missing_content',
]);

test('models returns the list of models exposed by the server', function () {
    Http::preventStrayRequests();

    Http::fake([
        'http://127.0.0.1:8080/v1/models' => Http::response([
            'object' => 'list',
            'data' => [
                [
                    'id' => 'DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf',
                    'owned_by' => 'llamacpp',
                ],
            ],
        ]),
    ]);

    $client = new LlamafileClient(
        baseUrl: 'http://127.0.0.1:8080',
        model: 'DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf',
    );

    $models = $client->models();

    expect($models)->toHaveCount(1)
        ->and($models[0]['id'])->toBe('DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf');
});

test('isHealthy returns true when server responds ok and false on non-ok response', function () {
    Http::preventStrayRequests();

    Http::fake([
        'http://127.0.0.1:8080/health' => Http::sequence()
            ->push(['status' => 'ok'], 200)
            ->push(['status' => 'loading model'], 503),
    ]);

    $client = new LlamafileClient(
        baseUrl: 'http://127.0.0.1:8080',
        model: 'test-model',
    );

    expect($client->isHealthy())->toBeTrue()
        ->and($client->isHealthy())->toBeFalse();
});

test('isHealthy returns false when server connection fails', function () {
    Http::preventStrayRequests();

    Http::fake([
        'http://127.0.0.1:8080/health' => Http::failedConnection(),
    ]);

    $client = new LlamafileClient(
        baseUrl: 'http://127.0.0.1:8080',
        model: 'test-model',
    );

    expect($client->isHealthy())->toBeFalse();
});
