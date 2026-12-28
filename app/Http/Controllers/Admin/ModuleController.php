<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\ReorderLessons;
use App\Actions\Kb\ReorderModules;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReorderLessonsRequest;
use App\Http\Requests\Admin\ReorderModulesRequest;
use Illuminate\Http\RedirectResponse;

class ModuleController extends Controller
{
    public function reorder(ReorderModulesRequest $request, ReorderModules $action): RedirectResponse
    {
        /** @var list<int> $ids */
        $ids = array_map('intval', $request->validated()['ids']);
        $action->execute($ids);

        return redirect()->back()->with('success', 'মডিউলের ক্রম আপডেট করা হয়েছে।');
    }

    public function reorderLessons(ReorderLessonsRequest $request, ReorderLessons $action): RedirectResponse
    {
        /** @var list<int> $ids */
        $ids = array_map('intval', $request->validated()['ids']);
        $action->execute($ids);

        return redirect()->back()->with('success', 'লেসনের ক্রম আপডেট করা হয়েছে।');
    }
}
