<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class MakeAdminCommand extends Command
{
    protected $signature = 'devpathshala:make-admin {email : Email address of the admin user}';

    protected $description = 'Promote an existing user to admin or create a new admin user';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));

        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $this->error('Please provide a valid email address.');

            return self::FAILURE;
        }

        $user = User::query()->where('email', $email)->first();

        if ($user === null) {
            $name = $this->ask('Name for new admin user', 'G.M Zesan');
            $password = $this->secret('Password for new admin user (min 8 chars)');

            if (! is_string($password) || strlen($password) < 8) {
                $this->error('Password must be at least 8 characters.');

                return self::FAILURE;
            }

            $user = new User([
                'name' => is_string($name) && trim($name) !== '' ? trim($name) : 'Admin',
                'email' => $email,
                'password' => Hash::make($password),
            ]);
            $user->email_verified_at = now();
        }

        $user->is_admin = true;
        $user->save();

        $this->info("Admin access granted to {$user->email}.");

        return self::SUCCESS;
    }
}
