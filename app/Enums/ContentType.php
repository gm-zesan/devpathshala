<?php

declare(strict_types=1);

namespace App\Enums;

enum ContentType: string
{
    case StartHere = 'start-here';
    case Guide = 'guide';
    case ProjectTutorial = 'project-tutorial';
    case ProjectIdeas = 'project-ideas';
    case Comparison = 'comparison';
    case QuickTip = 'quick-tip';
    case Benchmark = 'benchmark';
    case CheatSheet = 'cheat-sheet';
    case CliReference = 'cli-reference';
    case DocsMap = 'docs-map';
    case Faq = 'faq';
    case UpgradeGuide = 'upgrade-guide';
    case MigrationGuide = 'migration-guide';
    case Explainer = 'explainer';
    case Reference = 'reference';
    case NewsRelease = 'news-release';
    case Troubleshooting = 'troubleshooting';

    public function isQuickTip(): bool
    {
        return $this === self::QuickTip;
    }

    public function labelBn(): string
    {
        return match ($this) {
            self::StartHere => 'শুরু এখান থেকে',
            self::Guide => 'গাইড',
            self::ProjectTutorial => 'প্রজেক্ট টিউটোরিয়াল',
            self::ProjectIdeas => 'প্রজেক্ট আইডিয়া',
            self::Comparison => 'তুলনা',
            self::QuickTip => 'কুইক টিপস',
            self::Benchmark => 'বেঞ্চমার্ক',
            self::CheatSheet => 'চিট শিট',
            self::CliReference => 'CLI রেফারেন্স',
            self::DocsMap => 'ডকস ম্যাপ',
            self::Faq => 'FAQ',
            self::UpgradeGuide => 'আপগ্রেড গাইড',
            self::MigrationGuide => 'মাইগ্রেশন গাইড',
            self::Explainer => 'ব্যাখ্যা',
            self::Reference => 'রেফারেন্স',
            self::NewsRelease => 'রিলিজ ও নিউজ',
            self::Troubleshooting => 'সমস্যা সমাধান',
        };
    }
}
