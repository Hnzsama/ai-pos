<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default AI Server Configuration
    |--------------------------------------------------------------------------
    |
    | Configuration for connecting to the local llamafile OpenAI-compatible
    | inference server and pluggable AI Vision providers.
    |
    */

    'base_url' => env('AI_BASE_URL', 'http://127.0.0.1:8080'),

    'model' => env('AI_MODEL', 'DeepSeek-V4-Pro-Qwen3.5-4B-UNCENSORED-heretic.Q4_K_M.gguf'),

    'api_key' => env('AI_API_KEY'),

    'connect_timeout' => (int) env('AI_CONNECT_TIMEOUT', 5),

    'timeout' => (int) env('AI_TIMEOUT', 120),

    'temperature' => (float) env('AI_TEMPERATURE', 0.7),

    'max_tokens' => (int) env('AI_MAX_TOKENS', 2048),

    /*
    |--------------------------------------------------------------------------
    | AI Vision Provider Configuration
    |--------------------------------------------------------------------------
    |
    | Supported providers: "llamafile", "gemini", "openai".
    | Never expose these API keys to the frontend.
    |
    */

    'vision_provider' => env('AI_VISION_PROVIDER', 'llamafile'),

    'gemini' => [
        'api_key' => env('GEMINI_API_KEY'),
        'model' => env('GEMINI_MODEL', 'gemini-2.0-flash'),
        'base_url' => env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta'),
    ],

    'openai' => [
        'api_key' => env('OPENAI_API_KEY'),
        'model' => env('OPENAI_MODEL', 'gpt-4o-mini'),
        'base_url' => env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
    ],

];
