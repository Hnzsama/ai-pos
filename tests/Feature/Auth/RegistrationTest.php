<?php

use Laravel\Fortify\Features;

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register with a store', function () {
    $response = $this->post(route('register.store'), [
        'store_name' => 'Toko Test Sukses',
        'phone' => '081234567890',
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $this->assertDatabaseHas('tenants', [
        'name' => 'Toko Test Sukses',
        'phone' => '081234567890',
        'owner_name' => 'Test User',
    ]);
    $response->assertRedirect(route('dashboard', absolute: false));
});
