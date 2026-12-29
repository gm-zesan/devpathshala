<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();
        unset($validated['avatar'], $validated['remove_avatar']);

        $user->fill($validated);

        $currentAvatarPath = $user->getAttributes()['avatar_path'] ?? null;

        if ($request->boolean('remove_avatar') && is_string($currentAvatarPath) && $currentAvatarPath !== '') {
            Storage::disk('public')->delete($currentAvatarPath);
            $user->avatar_path = null;
            $currentAvatarPath = null;
        }

        if ($request->hasFile('avatar')) {
            if (is_string($currentAvatarPath) && $currentAvatarPath !== '') {
                Storage::disk('public')->delete($currentAvatarPath);
            }

            $user->avatar_path = $request->file('avatar')->store('avatars', 'public');
        }

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        $currentAvatarPath = $user->getAttributes()['avatar_path'] ?? null;

        if (is_string($currentAvatarPath) && $currentAvatarPath !== '') {
            Storage::disk('public')->delete($currentAvatarPath);
        }

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
