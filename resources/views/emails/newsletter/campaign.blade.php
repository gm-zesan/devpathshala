<!DOCTYPE html>
<html lang="{{ $isEnglish ? 'en' : 'bn' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $subject }}</title>
    <style>
        .dp-prose p { margin: 0 0 16px; }
        .dp-prose h2 { margin: 24px 0 10px; font-size: 17px; font-weight: 600; letter-spacing: -0.015em; color: #09090b; }
        .dp-prose h3 { margin: 20px 0 8px; font-size: 15px; font-weight: 600; color: #09090b; }
        .dp-prose ul, .dp-prose ol { margin: 0 0 16px; padding-left: 20px; }
        .dp-prose li { margin: 0 0 6px; }
        .dp-prose a { color: #09090b; text-decoration: underline; text-underline-offset: 3px; }
        .dp-prose code { background-color: #f4f4f5; color: #09090b; padding: 2px 5px; border-radius: 4px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; }
        .dp-prose pre { background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 8px; padding: 14px 16px; overflow-x: auto; margin: 0 0 16px; }
        .dp-prose pre code { background: transparent; padding: 0; font-size: 13px; }
        .dp-prose blockquote { margin: 0 0 16px; padding: 12px 16px; border: 1px solid #e4e4e7; background-color: #fafafa; border-radius: 8px; color: #27272a; }
    </style>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;padding:40px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left;">
                    <tr>
                        <td style="padding-bottom:24px;border-bottom:1px solid #e4e4e7;">
                            <a href="{{ $homeUrl }}" style="text-decoration:none;color:#09090b;font-size:14px;font-weight:600;letter-spacing:-0.01em;">
                                <span style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;background-color:#09090b;color:#ffffff;border-radius:4px;font-size:11px;font-weight:600;margin-right:8px;vertical-align:middle;">DP</span>
                                <span style="vertical-align:middle;">DevPathshala</span>
                            </a>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px 0;">
                            <h1 style="margin:0 0 18px;font-size:20px;font-weight:600;letter-spacing:-0.02em;line-height:1.35;color:#09090b;">
                                {{ $subject }}
                            </h1>

                            <div class="dp-prose" style="font-size:15px;line-height:1.75;color:#27272a;">
                                {!! $bodyHtml !!}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding-top:20px;border-top:1px solid #e4e4e7;font-size:12px;line-height:1.6;color:#71717a;">
                            @if ($isEnglish)
                                You are receiving this because you subscribed at DevPathshala.
                                <a href="{{ $unsubscribeUrl }}" style="color:#09090b;text-decoration:underline;">Unsubscribe</a>
                            @else
                                তুমি DevPathshala-তে সাবস্ক্রাইব করায় এই ইমেইলটি পেয়েছো।
                                <a href="{{ $unsubscribeUrl }}" style="color:#09090b;text-decoration:underline;">আনসাবস্ক্রাইব করো</a>।
                            @endif
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
