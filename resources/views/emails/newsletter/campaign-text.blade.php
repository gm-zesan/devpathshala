{{ $subject }}

{{ $plainBody }}

---
@if ($isEnglish)
You are receiving this because you subscribed at DevPathshala.
Unsubscribe: {{ $unsubscribeUrl }}
@else
তুমি DevPathshala-তে সাবস্ক্রাইব করায় এই ইমেইলটি পেয়েছো।
আনসাবস্ক্রাইব: {{ $unsubscribeUrl }}
@endif
