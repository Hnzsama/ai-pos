<?php

namespace App\Providers;

use App\Ai\Contracts\AiClient;
use App\Ai\LlamafileClient;
use App\Listeners\SendEmailVerificationNotification;
use Illuminate\Auth\Events\Registered;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(AiClient::class, function (): LlamafileClient {
            $baseUrl = config('ai.base_url');
            $model = config('ai.model');
            $apiKey = config('ai.api_key');
            $connectTimeout = config('ai.connect_timeout');
            $timeout = config('ai.timeout');
            $temperature = config('ai.temperature');
            $maxTokens = config('ai.max_tokens');

            return new LlamafileClient(
                baseUrl: is_string($baseUrl) ? $baseUrl : 'http://127.0.0.1:8080',
                model: is_string($model) ? $model : '',
                apiKey: is_string($apiKey) && $apiKey !== '' ? $apiKey : null,
                connectTimeout: is_numeric($connectTimeout) ? (int) $connectTimeout : 5,
                timeout: is_numeric($timeout) ? (int) $timeout : 120,
                temperature: is_numeric($temperature) ? (float) $temperature : 0.7,
                maxTokens: is_numeric($maxTokens) ? (int) $maxTokens : 2048,
            );
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Event::listen(Registered::class, SendEmailVerificationNotification::class);

        $this->configureDefaults();

        // if (app()->isLocal()) {
        //     URL::forceScheme('https');
        // }
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
