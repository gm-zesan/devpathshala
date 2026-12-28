<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Models\Module;
use Illuminate\Support\Facades\DB;

class ReorderModules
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
            foreach ($orderedIds as $index => $moduleId) {
                Module::query()
                    ->where('id', $moduleId)
                    ->update(['sort_order' => $index + 1]);
            }
        });

        $this->cacheInvalidator->execute();
    }
}
