<?php

namespace App\Listeners;

use Illuminate\Auth\Events\Registered;
use Illuminate\Contracts\Auth\MustVerifyEmail;

class SendEmailVerificationNotification
{
    public function handle(Registered $event): void
    {
        if ($event->user instanceof MustVerifyEmail) {
            $event->user->sendEmailVerificationNotification();
        }
    }
}