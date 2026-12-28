<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\ParseMarkdownFile;
use App\Actions\Kb\RenderArticleHtml;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PreviewMarkdownRequest;
use App\Models\Article;
use App\Services\Kb\ContentRepository;
use App\Services\Kb\FrontmatterValidator;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PreviewController extends Controller
{
    public function index(): Response
    {
        $articles = Article::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'slug', 'title_bn', 'source_path']);

        return Inertia::render('admin/preview/index', [
            'articles' => $articles,
        ]);
    }

    public function store(
        PreviewMarkdownRequest $request,
        ParseMarkdownFile $parser,
        FrontmatterValidator $validator,
        RenderArticleHtml $renderer,
        ContentRepository $repository,
    ): JsonResponse|Response {
        $validated = $request->validated();
        $articleId = $validated['article_id'] ?? null;
        $rawInput = $validated['markdown'] ?? null;

        $validationMessages = [];
        $sourcePath = 'preview.md';
        $body = '';

        if (is_int($articleId) || (is_string($articleId) && $articleId !== '')) {
            $article = Article::query()->findOrFail((int) $articleId);
            $sourcePath = $article->source_path;
            try {
                $rawContent = $repository->readFile($article->source_path);
                $raw = $parser->extractRaw($article->source_path, $rawContent);
                $check = $validator->validateFile($raw, strict: true);
                $validationMessages = array_merge($check['errors'], $check['warnings']);
                $body = $raw['body'];
            } catch (Throwable) {
                $body = $article->markdown_body;
            }
        }

        if (is_string($rawInput) && trim($rawInput) !== '') {
            $normalized = str_replace(["\r\n", "\r"], "\n", $rawInput);
            if (str_starts_with($normalized, "---\n")) {
                try {
                    $raw = $parser->extractRaw($sourcePath, $normalized);
                    $check = $validator->validateFile($raw, strict: true);
                    $validationMessages = array_merge($check['errors'], $check['warnings']);
                    $body = $raw['body'];
                } catch (Throwable $exception) {
                    $validationMessages[] = $exception->getMessage();
                    $body = $normalized;
                }
            } else {
                $body = $normalized;
                if (preg_match('/[\x{2013}\x{2014}]/u', $body) === 1) {
                    $validationMessages[] = 'প্রোজে em-dash বা en-dash পাওয়া গেছে।';
                }
            }
        }

        $lookup = Article::query()
            ->get(['slug', 'track', 'content_type', 'status', 'admin_status_override'])
            ->mapWithKeys(fn (Article $a): array => [
                $a->slug => [
                    'track' => $a->track->value,
                    'content_type' => $a->content_type->value,
                    'is_public' => $a->isPublic(),
                ],
            ])
            ->all();

        $rendered = $renderer->execute($body, $lookup, $sourcePath);
        $validationMessages = array_values(array_unique(array_merge($validationMessages, $rendered->warnings)));

        $payload = [
            'html' => $rendered->html,
            'toc' => $rendered->toc,
            'readTimeMin' => $rendered->computedReadTimeMin,
            'messages' => $validationMessages,
        ];

        if ($request->header('X-Inertia')) {
            return Inertia::render('admin/preview/index', [
                'articles' => Article::query()->orderBy('id')->get(['id', 'slug', 'title_bn', 'source_path']),
                'preview' => $payload,
            ]);
        }

        return response()->json($payload);
    }
}
