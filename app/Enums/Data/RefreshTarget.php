<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum RefreshTarget: string
{
    case Stats = 'stats';
    case Releases = 'releases';
    case News = 'news';
    case Links = 'links';
    case Feeds = 'feeds';
}
