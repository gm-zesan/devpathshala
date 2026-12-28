<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Models\Lesson;
use Illuminate\Support\Facades\DB;

class ReorderLessons
{
    public function __construct(
        private readonly InvalidateKbCache $cacheInvalidator,
    ) {}

    /**
     * @param  list<int>  $orderedIds
     */
    public function execute(array $orderedIds): void
    {
        DB::transaction(function () use ($orderedIds): void {
            foreach ($orderedIds as $index => $lessonId) {
                Lesson::query()
                    ->where('id', $lessonId)
                    ->update(['sort_order' => $index + 1]);
            }
        });

        $this->cacheInvalidator->execute();
    }
}
