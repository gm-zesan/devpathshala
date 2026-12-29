import { Head, useForm, usePage } from '@inertiajs/react';
import {
    Camera,
    Check,
    Github,
    Globe,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useInitials } from '@/hooks/use-initials';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;
    const getInitials = useInitials();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const form = useForm<{
        name: string;
        email: string;
        username: string;
        headline: string;
        bio: string;
        github_url: string;
        website_url: string;
        avatar: File | null;
        remove_avatar: boolean;
    }>({
        name: auth.user.name ?? '',
        email: auth.user.email ?? '',
        username: auth.user.username ?? '',
        headline: auth.user.headline ?? '',
        bio: auth.user.bio ?? '',
        github_url: auth.user.github_url ?? '',
        website_url: auth.user.website_url ?? '',
        avatar: null,
        remove_avatar: false,
    });

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (!file) {
            return;
        }

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        setPreviewUrl(URL.createObjectURL(file));
        form.setData((prev) => ({
            ...prev,
            avatar: file,
            remove_avatar: false,
        }));
    };

    const handleRemoveAvatar = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        form.setData((prev) => ({
            ...prev,
            avatar: null,
            remove_avatar: true,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        form.transform((data) => ({
            ...data,
            _method: 'patch',
        }));

        form.post(ProfileController.update.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                }
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                form.setData((prev) => ({
                    ...prev,
                    avatar: null,
                    remove_avatar: false,
                }));
            },
        });
    };

    const currentAvatarSrc = form.data.remove_avatar
        ? undefined
        : (previewUrl ?? auth.user.avatar);

    const hasAvatar = Boolean(currentAvatarSrc);

    const joinedDate = auth.user.created_at
        ? new Date(auth.user.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
          })
        : null;

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="max-w-2xl space-y-8">
                {/* Account Summary Card */}
                <section className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <Avatar className="size-16 rounded-full border border-zinc-200 dark:border-zinc-700">
                                <AvatarImage
                                    src={currentAvatarSrc}
                                    alt={auth.user.name}
                                    className="object-cover"
                                />
                                <AvatarFallback className="bg-zinc-950 text-base font-medium text-white dark:bg-white dark:text-zinc-950">
                                    {getInitials(auth.user.name)}
                                </AvatarFallback>
                            </Avatar>

                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="truncate text-base font-semibold text-zinc-950 dark:text-white">
                                        {auth.user.name}
                                    </h2>
                                    {auth.user.is_admin && (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                            <ShieldCheck className="size-3" />
                                            Admin
                                        </span>
                                    )}
                                </div>

                                <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                                    {auth.user.username
                                        ? `@${auth.user.username}`
                                        : auth.user.email}
                                    {auth.user.headline
                                        ? ` · ${auth.user.headline}`
                                        : ''}
                                </p>

                                {joinedDate && (
                                    <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                                        Member since {joinedDate}
                                    </p>
                                )}

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        className="inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600"
                                    >
                                        <Camera className="size-3" />
                                        <span>Change photo</span>
                                    </button>
                                    {hasAvatar && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveAvatar}
                                            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-zinc-500 transition-colors hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
                                        >
                                            <Trash2 className="size-3" />
                                            <span>Remove</span>
                                        </button>
                                    )}
                                </div>
                                <InputError
                                    className="mt-1.5"
                                    message={form.errors.avatar}
                                />
                            </div>
                        </div>

                        {(auth.user.github_url || auth.user.website_url) && (
                            <div className="flex items-center gap-2">
                                {auth.user.github_url && (
                                    <a
                                        href={auth.user.github_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="GitHub profile"
                                        className="inline-flex size-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-white"
                                    >
                                        <Github className="size-4" />
                                    </a>
                                )}
                                {auth.user.website_url && (
                                    <a
                                        href={auth.user.website_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="Personal website"
                                        className="inline-flex size-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-white"
                                    >
                                        <Globe className="size-4" />
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                {/* Profile Form */}
                <div className="space-y-6">
                    <Heading
                        variant="small"
                        title="Developer Profile"
                        description="Update your identity, bio, and developer links"
                    />

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    name="name"
                                    required
                                    autoComplete="name"
                                    placeholder="Full name"
                                />
                                <InputError message={form.errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="username">Username</Label>
                                <Input
                                    id="username"
                                    value={form.data.username}
                                    onChange={(e) =>
                                        form.setData('username', e.target.value)
                                    }
                                    name="username"
                                    autoComplete="username"
                                    placeholder="e.g. gmzesan"
                                    className="font-mono"
                                />
                                <InputError message={form.errors.username} />
                            </div>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) =>
                                        form.setData('email', e.target.value)
                                    }
                                    name="email"
                                    required
                                    autoComplete="email"
                                    placeholder="Email address"
                                />
                                <InputError message={form.errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="headline">Headline</Label>
                                <Input
                                    id="headline"
                                    value={form.data.headline}
                                    onChange={(e) =>
                                        form.setData('headline', e.target.value)
                                    }
                                    name="headline"
                                    maxLength={120}
                                    placeholder="e.g. Laravel, Rust & Go Developer"
                                />
                                <InputError message={form.errors.headline} />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="bio">Bio</Label>
                                <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                    {form.data.bio.length}/500
                                </span>
                            </div>
                            <textarea
                                id="bio"
                                name="bio"
                                rows={3}
                                maxLength={500}
                                value={form.data.bio}
                                onChange={(e) =>
                                    form.setData('bio', e.target.value)
                                }
                                placeholder="Tell others a little about what you build..."
                                className="w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-950 transition-[border-color,box-shadow] outline-none placeholder:text-zinc-400 focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus-visible:border-white dark:focus-visible:ring-white/15"
                            />
                            <InputError message={form.errors.bio} />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="github_url">GitHub URL</Label>
                                <Input
                                    id="github_url"
                                    type="url"
                                    value={form.data.github_url}
                                    onChange={(e) =>
                                        form.setData(
                                            'github_url',
                                            e.target.value,
                                        )
                                    }
                                    name="github_url"
                                    placeholder="https://github.com/username"
                                    className="font-mono text-xs"
                                />
                                <InputError message={form.errors.github_url} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="website_url">Website URL</Label>
                                <Input
                                    id="website_url"
                                    type="url"
                                    value={form.data.website_url}
                                    onChange={(e) =>
                                        form.setData(
                                            'website_url',
                                            e.target.value,
                                        )
                                    }
                                    name="website_url"
                                    placeholder="https://example.com"
                                    className="font-mono text-xs"
                                />
                                <InputError message={form.errors.website_url} />
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-1">
                            <Button
                                disabled={form.processing}
                                data-test="update-profile-button"
                            >
                                Save changes
                            </Button>

                            {form.recentlySuccessful && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                    <Check className="size-3.5 text-[#16A34A]" />
                                    Saved
                                </span>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
